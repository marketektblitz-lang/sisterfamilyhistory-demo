import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { X, Check } from 'lucide-react'
import { cx } from '../lib/util'

export function Modal({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title} className={cx('flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="font-serif text-lg font-semibold">{title}</h3>
          <button aria-label="Close" onClick={onClose} className="rounded p-1 hover:bg-mist"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

type ToastAction = { label: string; fn: () => void }
type Toast = { id: number; msg: string; action?: ToastAction }
type ToastFn = (m: string, action?: ToastAction) => void
const ToastCtx = createContext<ToastFn>(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastHost({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([])
  const push = useCallback<ToastFn>((msg, action) => { const id = Date.now() + Math.random(); setList(l => [...l, { id, msg, action }]); setTimeout(() => setList(l => l.filter(x => x.id !== id)), action ? 8000 : 3500) }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 flex-col gap-2" aria-live="polite">
        {list.map(t => <div key={t.id} className="pointer-events-auto flex items-center gap-3 rounded-lg bg-ink px-4 py-2.5 text-sm text-white shadow-lg"><Check size={15} className="text-brand" /><span>{t.msg}</span>{t.action && <button className="font-semibold underline" onClick={() => { t.action!.fn(); setList(l => l.filter(x => x.id !== t.id)) }}>{t.action.label}</button>}</div>)}
      </div>
    </ToastCtx.Provider>
  )
}

export function Confirm({ title, body, confirmLabel, onConfirm, onClose }: { title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button></>}>
      <div className="text-sm text-slate2">{body}</div>
    </Modal>
  )
}

const TONES: Record<string, string> = {
  gray: 'bg-mist text-slate2', brand: 'bg-brand-lt text-brand-dk', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', blue: 'bg-sky-50 text-sky-700', dark: 'bg-ink text-white', red: 'bg-red-50 text-red-700',
}
export const Badge = ({ children, tone = 'gray' }: { children: ReactNode; tone?: keyof typeof TONES }) => <span className={cx('inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium', TONES[tone])}>{children}</span>
export const statusTone = (s: string): keyof typeof TONES => ({ Active: 'green', Paid: 'green', Accepted: 'green', Submitted: 'green', Positive: 'green', Delivered: 'green', Resolved: 'green', Completed: 'gray', 'On hold': 'amber', Sent: 'blue', Viewed: 'blue', 'In progress': 'blue', 'Ready for review': 'amber', Draft: 'gray', Overdue: 'red', Declined: 'red', Lost: 'red', Negative: 'amber', Inconclusive: 'gray', 'Brick wall': 'red', Open: 'gray', 'Not started': 'gray', 'New inquiry': 'brand', 'Consultation booked': 'blue', 'Quote sent': 'amber', Scheduled: 'blue', Canceled: 'gray' } as Record<string, keyof typeof TONES>)[s] || 'gray'

export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-serif text-2xl font-semibold sm:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-slate2">{sub}</p>}</div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </div>
  )
}
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto border-b border-line" role="tablist">
      {tabs.map(t => <button key={t} role="tab" aria-selected={t === value} onClick={() => onChange(t)} className={cx('whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium', t === value ? 'border-brand text-ink' : 'border-transparent text-slate2 hover:text-ink')}>{t}</button>)}
    </div>
  )
}
export const Progress = ({ pct, tone = 'brand' }: { pct: number; tone?: 'brand' | 'dark' | 'red' | 'amber' }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-line"><div className={cx('h-full rounded-full', tone === 'brand' ? 'bg-brand' : tone === 'dark' ? 'bg-ink' : tone === 'red' ? 'bg-red-500' : 'bg-amber-500')} style={{ width: `${Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0}%` }} /></div>
)
export const Stat = ({ label, value, sub, onClick }: { label: string; value: ReactNode; sub?: ReactNode; onClick?: () => void }) => (
  <button onClick={onClick} className="card p-4 text-left transition hover:border-brand/60 hover:shadow-sm"><div className="text-xs font-medium uppercase tracking-wide text-slate2">{label}</div><div className="mt-1 font-serif text-2xl font-semibold">{value}</div>{sub && <div className="mt-0.5 text-xs text-slate2">{sub}</div>}</button>
)
export const Field = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => <label className={cx('block', className)}><span className="lbl">{label}</span>{children}</label>
export const Avatar = ({ name, size = 28 }: { name: string; size?: number }) => <span style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">{name.split(' ').map(x => x[0]).slice(0, 2).join('')}</span>
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition', checked ? 'bg-brand' : 'bg-line')}><span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-[22px]' : 'left-0.5')} /></button>
}
export const Table = ({ children }: { children: ReactNode }) => <div className="card overflow-x-auto"><table className="w-full min-w-[560px]">{children}</table></div>
