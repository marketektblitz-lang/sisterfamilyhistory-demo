import { useSyncExternalStore } from 'react'
import type { State } from './types'
import { seed } from './seed'
const KEY = 'sfh-demo-v1'
function load(): State {
  try { const r = localStorage.getItem(KEY); if (r) { const s = JSON.parse(r); if (s.v === 1) return s } } catch { /* ignore */ }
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
