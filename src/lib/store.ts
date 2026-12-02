import { useSyncExternalStore } from 'react'
import type { State } from './types'
import { seed } from './seed'
const KEY = 'sfh-demo-v1'
function migrate(s: any): State {
  const fresh = seed()
  if (!s || s.v !== 1) return fresh
  s.settings = s.settings || fresh.settings
  s.settings.business = { ...fresh.settings.business, ...(s.settings.business || {}) }
  s.settings.google = { ...fresh.settings.google, ...(s.settings.google || {}) }
  if (!Array.isArray(s.reviews)) s.reviews = fresh.reviews
  if (!Array.isArray(s.consultations)) s.consultations = fresh.consultations
  return s as State
}
function load(): State {
  try { const r = localStorage.getItem(KEY); if (r) { const s = migrate(JSON.parse(r)); try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } return s } } catch { /* ignore */ }
  const s = seed(); try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ }
  return s
}
let state: State = load()
const subs = new Set<() => void>()
const emit = () => subs.forEach(f => f())
export function update(fn: (s: State) => void) {
  const n = structuredClone(state); fn(n); state = n
  try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* ignore */ }
  emit()
}
export function replaceState(s: State) { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } emit() }
export function resetDemo() { replaceState(seed()) }
window.addEventListener('storage', e => { if (e.key === KEY) { state = load(); emit() } })
export const getState = () => state
export function useStore(): State { return useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb) } }, () => state) }
