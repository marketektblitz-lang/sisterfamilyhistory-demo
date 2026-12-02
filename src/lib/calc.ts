import type { Invoice, QItem, Quote, State, Project } from './types'
import { today } from './util'
export const lineTotal = (i: QItem) => Math.round(i.qty * i.price * 100) / 100
export const subtotal = (items: QItem[]) => items.reduce((a, i) => a + lineTotal(i), 0)
export const clampPct = (n: number) => Math.min(100, Math.max(0, Number.isFinite(+n) ? +n : 0))
export const quoteTotal = (q: Quote) => Math.max(0, Math.round(subtotal(q.items) * (1 - clampPct(q.discountPct) / 100) * 100) / 100)
export const quoteDeposit = (q: Quote) => Math.max(0, Math.round(quoteTotal(q) * clampPct(q.depositPct)) / 100)
export const invTotal = (i: Invoice) => Math.max(0, subtotal(i.items))
export const invStatus = (i: Invoice): 'Draft' | 'Sent' | 'Overdue' | 'Paid' => i.status === 'Sent' && i.due < today() ? 'Overdue' : i.status
export function peekNumber(prefix: string, list: { number: string }[], counter?: { seq?: number }) {
  const nums = list.map(x => { const m = String(x.number || '').match(/(\d+)\s*$/); return m ? parseInt(m[1], 10) : 0 })
  return `${prefix}${Math.max(1000, counter?.seq || 0, 0, ...nums) + 1}`
}
export function nextNumber(prefix: string, list: { number: string }[], counter?: { seq?: number }) {
  const num = peekNumber(prefix, list, counter)
  if (counter) { const m = num.match(/(\d+)\s*$/); counter.seq = m ? parseInt(m[1], 10) : counter.seq }
  return num
}
export const nextProjectCode = (s: State, name: string) => {
  const pre = (name.split(' ').filter(Boolean).slice(-1)[0] || 'PROJ').slice(0, 4).toUpperCase()
  const nums = s.projects.map(p => { const m = p.code.match(/-(\d+)$/); return m ? parseInt(m[1], 10) : 0 })
  const n = Math.max(s.settings.projectSeq || 0, 0, ...nums) + 1
  s.settings.projectSeq = n
  return `${pre}-${n}`
}
export const hoursUsed = (p: Project) => p.log.reduce((a, l) => a + l.hours, 0)
export const hoursPct = (p: Project) => p.hoursAuthorized > 0 ? (hoursUsed(p) / p.hoursAuthorized) * 100 : 0
export const unitLabel = (u: string) => ({ flat: 'flat fee', hour: 'per hour', item: 'per item', session: 'per session' } as Record<string, string>)[u]
export function clientOf(s: State, id?: string) {
  const c = id ? s.contacts.find(x => x.id === id) : undefined
  if (c && !c.archived) return c
  if (c && c.archived) return c
  return undefined
}
/** Display name for a contact id, even if the client was deleted. */
export function clientLabel(s: State, id?: string) {
  const c = id ? s.contacts.find(x => x.id === id) : undefined
  if (!c) return 'Former client'
  if (c.archived) return c.name.trim() ? `Former client · ${c.name}` : 'Former client'
  return c.name || 'Former client'
}
export const clientName = (s: State, id?: string) => clientLabel(s, id)
export function intakeDisplayName(s: State, i: { contactId?: string; answers?: Record<string, any> }) {
  const c = i.contactId ? s.contacts.find(x => x.id === i.contactId && !x.archived) : undefined
  if (c?.name) return c.name
  const n = String(i.answers?.['client.name'] || '').trim()
  if (n) return n
  const arch = i.contactId ? s.contacts.find(x => x.id === i.contactId) : undefined
  if (arch) return clientLabel(s, arch.id)
  return 'Unassigned'
}
export function intakeFiles(s: State, intakeId: string) {
  const i = s.intakes.find(x => x.id === intakeId)
  const ids = new Set((i?.persons || []).map(p => p.id))
  return s.files.filter(f => f.intakeId === intakeId && (!f.personId || ids.has(f.personId)))
}
export function logActivity(s: State, entity: State['activity'][number]['entity'], entityId: string, text: string, kind: State['activity'][number]['kind'] = 'system', by?: string) {
  s.activity.unshift({ id: Math.random().toString(36).slice(2, 10), entity, entityId, text, date: today(), by: by || s.settings.userName, kind })
}
