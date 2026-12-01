import type { Invoice, QItem, Quote, State, Project } from './types'
import { today } from './util'
export const lineTotal = (i: QItem) => Math.round(i.qty * i.price * 100) / 100
export const subtotal = (items: QItem[]) => items.reduce((a, i) => a + lineTotal(i), 0)
export const quoteTotal = (q: Quote) => Math.round(subtotal(q.items) * (1 - q.discountPct / 100) * 100) / 100
export const quoteDeposit = (q: Quote) => Math.round(quoteTotal(q) * q.depositPct) / 100
export const invTotal = (i: Invoice) => subtotal(i.items)
export const invStatus = (i: Invoice): 'Draft' | 'Sent' | 'Overdue' | 'Paid' => i.status === 'Sent' && i.due < today() ? 'Overdue' : i.status
export const nextNumber = (prefix: string, list: { number: string }[]) => `${prefix}${String(1001 + list.length)}`
export const hoursUsed = (p: Project) => p.log.reduce((a, l) => a + l.hours, 0)
export const unitLabel = (u: string) => ({ flat: 'flat fee', hour: 'per hour', item: 'per item', session: 'per session' } as Record<string, string>)[u]
export const clientName = (s: State, id?: string) => s.contacts.find(c => c.id === id)?.name || 'Client'
export function logActivity(s: State, entity: State['activity'][number]['entity'], entityId: string, text: string, kind: State['activity'][number]['kind'] = 'system', by?: string) {
  s.activity.unshift({ id: Math.random().toString(36).slice(2, 10), entity, entityId, text, date: today(), by: by || s.settings.userName, kind })
}
