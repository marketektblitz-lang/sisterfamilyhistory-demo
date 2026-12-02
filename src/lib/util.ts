export const pad = (n: number) => String(n).padStart(2, '0')
export const TZ = 'America/Los_Angeles'
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromISO = (s: string) => new Date(s + 'T12:00:00')
export const today = () => localISODate()
export const addDays = (s: string, n: number) => { const d = fromISO(s); d.setDate(d.getDate() + n); return toISO(d) }
export const diffDays = (a: string, b: string) => Math.round((fromISO(a).getTime() - fromISO(b).getTime()) / 86400000)
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const money2 = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })

/** Parse a date-only value as a calendar date, or a timestamp in UTC (if it has a time). */
export function parseStamp(s: string): Date {
  const raw = s.trim()
  if (/T|\d{2}:\d{2}/.test(raw) && raw.length > 10) {
    if (/Z|[+-]\d{2}:?\d{2}$/.test(raw)) return new Date(raw)
    return new Date(raw + 'Z')
  }
  return fromISO(raw.slice(0, 10))
}
function hasTime(s: string) { return /T|\d{2}:\d{2}/.test(s) && s.trim().length > 10 }
export const fmtDate = (s?: string) => {
  if (!s) return '—'
  if (hasTime(s)) return parseStamp(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: TZ })
  return fromISO(s.slice(0, 10)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}
export const fmtShort = (s?: string) => {
  if (!s) return '—'
  if (hasTime(s)) return parseStamp(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: TZ })
  return fromISO(s.slice(0, 10)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
export const fmtDateTime = (s?: string) => s ? parseStamp(s).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: TZ }) : 'Never'
export const localISODate = (d = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const g = (t: string) => parts.find(p => p.type === t)?.value || ''
  return `${g('year')}-${g('month')}-${g('day')}`
}
export const initials = (n: string) => n.split(' ').filter(Boolean).map(x => x[0]).slice(0, 2).join('')
export const cx = (...a: (string | false | undefined | null)[]) => a.filter(Boolean).join(' ')
export const uid = () => Math.random().toString(36).slice(2, 10)
export const kb = (n: number) => n >= 1024 ? `${(n / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n))} KB`
export function download(name: string, text: string | Blob, mime = 'text/plain') {
  const b = text instanceof Blob ? text : new Blob([text], { type: mime }); const u = URL.createObjectURL(b); const a = document.createElement('a')
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 500)
}
export const telHref = (p: string) => 'tel:' + p.replace(/\D/g, '')
export const isHttp = (s?: string) => !!s && /^https?:\/\//i.test(s)
