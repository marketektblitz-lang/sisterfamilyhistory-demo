import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarPlus } from 'lucide-react'
import { useStore, update } from '../lib/store'
import type { Consultation } from '../lib/types'
import { Badge, Field, Modal, PageHeader, statusTone, useToast } from '../components/ui'
import { CONSULT_TYPES } from '../lib/demo'
import { bookConsultation } from '../lib/actions'
import { cx, fmtDate, today } from '../lib/util'
import { clientLabel, logActivity } from '../lib/calc'

const TIMES = ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM']

export default function Consultations() {
  const s = useStore(); const toast = useToast(); const [sp, setSp] = useSearchParams()
  const focus = sp.get('id')
  const cursor = sp.get('month') || today().slice(0, 7)
  const [sel, setSel] = useState<string | null>(focus)
  const [add, setAdd] = useState(sp.get('new') === '1')
  const [day, setDay] = useState<string | null>(null)
  const list = [...s.consultations].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  const upcoming = list.filter(c => c.status === 'Scheduled' && c.date >= today())
  const [y, m] = cursor.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const startDow = (first.getDay() + 6) % 7 // Monday-first
  const daysIn = new Date(y, m, 0).getDate()
  const cells = useMemo(() => {
    const a: (string | null)[] = [...Array(startDow)].map(() => null)
    for (let d = 1; d <= daysIn; d++) a.push(`${cursor}-${String(d).padStart(2, '0')}`)
    while (a.length % 7) a.push(null)
    return a
  }, [cursor, startDow, daysIn])
  const shift = (n: number) => {
    const dt = new Date(y, m - 1 + n, 1)
    setSp({ month: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}` })
  }
  const appts = (d: string) => list.filter(c => c.date === d)
  const open = sel ? s.consultations.find(c => c.id === sel) : undefined
  return (
    <div>
      <PageHeader title="Consultations" sub="Booked conversations from the website and ones you add here. Times are Pacific Time." actions={<button className="btn btn-primary" onClick={() => setAdd(true)}><CalendarPlus size={15} />New consultation</button>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button className="btn btn-ghost btn-sm" onClick={() => shift(-1)}>Previous</button>
            <h2 className="font-serif text-lg font-semibold">{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => shift(1)}>Next</button>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-slate2">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div key={d} className="py-1">{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              const items = d ? appts(d) : []
              return (
                <button key={i} type="button" disabled={!d} onClick={() => d && (items[0] ? setDay(d) : setDay(d))} className={cx('min-h-[64px] rounded-lg border p-1 text-left text-xs sm:min-h-[84px]', !d ? 'border-transparent' : d === today() ? 'border-brand bg-brand-lt/60' : 'border-line bg-white hover:border-brand')}>
                  {d && <div className={cx('font-semibold', d === today() ? 'text-brand-dk' : '')}>{Number(d.slice(8))}</div>}
                  {items.slice(0, 2).map(c => <div key={c.id} className={cx('mt-0.5 truncate rounded px-1 py-0.5', c.status === 'Canceled' ? 'bg-mist text-slate2 line-through' : c.status === 'Completed' ? 'bg-emerald-50 text-emerald-800' : 'bg-brand-lt text-ink')}>{c.time} {clientLabel(s, c.contactId).replace(/^Former client · /, '').split(' ')[0]}</div>)}
                  {items.length > 2 && <div className="text-[10px] text-slate2">+{items.length - 2} more</div>}
                </button>
              )
            })}
          </div>
        </div>
        <div className="card p-4">
          <h2 className="mb-2 font-serif text-lg font-semibold">Upcoming</h2>
          {upcoming.length === 0 && <p className="text-sm text-slate2">No upcoming consultations.</p>}
          <ul className="divide-y divide-line">{upcoming.map(c => { const name = clientLabel(s, c.contactId); return (
            <li key={c.id}><button type="button" className="w-full py-2.5 text-left text-sm hover:bg-mist" onClick={() => setSel(c.id)}>
              <div className="font-semibold">{name}</div>
              <div className="text-xs text-slate2">{c.type}</div>
              <div className="text-xs text-slate2">{fmtDate(c.date)} · {c.time} PT · {c.duration} min</div>
            </button></li>
          ) })}</ul>
          <h2 className="mb-2 mt-5 font-serif text-lg font-semibold">All consultations</h2>
          <ul className="divide-y divide-line max-h-80 overflow-auto">{[...list].reverse().map(c => { const name = clientLabel(s, c.contactId); return (
            <li key={c.id}><button type="button" className="flex w-full items-center justify-between gap-2 py-2 text-left text-sm hover:bg-mist" onClick={() => setSel(c.id)}>
              <span><b>{name}</b><span className="block text-xs text-slate2">{fmtDate(c.date)} · {c.time}</span></span>
              <Badge tone={statusTone(c.status)}>{c.status}</Badge>
            </button></li>
          ) })}</ul>
        </div>
      </div>
      {day && <DayModal date={day} onClose={() => setDay(null)} onOpen={id => { setDay(null); setSel(id) }} onAdd={() => { setDay(null); setAdd(true) }} />}
      {open && <ConsultModal c={open} onClose={() => setSel(null)} />}
      {add && <AddConsult onClose={() => setAdd(false)} />}
    </div>
  )
}

function DayModal({ date, onClose, onOpen, onAdd }: { date: string; onClose: () => void; onOpen: (id: string) => void; onAdd: () => void }) {
  const s = useStore(); const items = s.consultations.filter(c => c.date === date)
  return (
    <Modal title={fmtDate(date)} onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Close</button><button className="btn btn-primary" onClick={onAdd}>Add consultation</button></>}>
      {items.length === 0 && <p className="text-sm text-slate2">No consultations on this day.</p>}
      <ul className="space-y-2">{items.map(c => { const name = clientLabel(s, c.contactId); return (
        <li key={c.id}><button type="button" className="w-full rounded-lg border border-line p-3 text-left text-sm hover:border-brand" onClick={() => onOpen(c.id)}>
          <div className="flex items-center justify-between"><b>{name}</b><Badge tone={statusTone(c.status)}>{c.status}</Badge></div>
          <div className="text-slate2">{c.time} PT · {c.duration} min · {c.type}</div>
        </button></li>
      ) })}</ul>
    </Modal>
  )
}

function ConsultModal({ c, onClose }: { c: Consultation; onClose: () => void }) {
  const s = useStore(); const toast = useToast(); const cl = s.contacts.find(x => x.id === c.contactId); const cName = clientLabel(s, c.contactId)
  const set = (status: Consultation['status']) => { update(q => { q.consultations.find(x => x.id === c.id)!.status = status; logActivity(q, 'contact', c.contactId, `Consultation marked ${status.toLowerCase()}.`) }); toast('Consultation updated'); onClose() }
  return (
    <Modal title={c.type} onClose={onClose} footer={<button className="btn btn-ghost" onClick={onClose}>Close</button>}>
      <div className="space-y-2 text-sm">
        <p><b>Client:</b> {cl && !cl.archived ? <Link className="text-brand-dk underline" to={`/app/clients/${cl.id}`}>{cl.name}</Link> : cName}</p>
        {cl && <p className="text-slate2">{cl.email}{cl.phone ? ` · ${cl.phone}` : ''}</p>}
        <p><b>When:</b> {fmtDate(c.date)} at {c.time} Pacific Time ({c.duration} minutes)</p>
        <p><b>Status:</b> <Badge tone={statusTone(c.status)}>{c.status}</Badge></p>
        {c.notes && <p><b>Notes:</b> {c.notes}</p>}
        {c.leadId && <p><Link className="font-semibold text-brand-dk underline" to="/app/leads">Open leads</Link></p>}
      </div>
      {c.status === 'Scheduled' && <div className="mt-4 flex flex-wrap gap-2"><button className="btn btn-primary" onClick={() => set('Completed')}>Mark completed</button><button className="btn btn-ghost" onClick={() => set('Canceled')}>Cancel consultation</button></div>}
    </Modal>
  )
}

function AddConsult({ onClose }: { onClose: () => void }) {
  const s = useStore(); const toast = useToast()
  const [f, setF] = useState({ contactId: s.contacts.find(c => !c.archived)?.id || '', type: CONSULT_TYPES[0].name, date: today(), time: '10:00 AM', duration: 45, notes: '' })
  const [err, setErr] = useState('')
  const save = () => {
    setErr('')
    if (!f.date) { setErr('Please choose a date.'); return }
    const typ = CONSULT_TYPES.find(t => t.name === f.type)
    const c = s.contacts.find(x => x.id === f.contactId && !x.archived)
    if (!c) { setErr('Choose a client.'); return }
    let r: ReturnType<typeof bookConsultation> | undefined
    update(q => { r = bookConsultation(q, { name: c.name, email: c.email, phone: c.phone, notes: f.notes, type: f.type, date: f.date, time: f.time, duration: typ?.minutes || f.duration, line: typ?.line, contactId: c.id, createLead: false }) })
    if (r && 'error' in r && r.error) { setErr(r.error); toast(r.error); return }
    toast('Consultation booked')
    onClose()
  }
  return (
    <Modal title="New consultation" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!f.date || !f.contactId} onClick={save}>Save</button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Client"><select className="inp" value={f.contactId} onChange={e => setF({ ...f, contactId: e.target.value })}>{s.contacts.filter(c => !c.archived).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Type"><select className="inp" value={f.type} onChange={e => setF({ ...f, type: e.target.value, duration: CONSULT_TYPES.find(t => t.name === e.target.value)?.minutes || f.duration })}>{CONSULT_TYPES.map(t => <option key={t.id}>{t.name}</option>)}</select></Field>
        <Field label="Date"><input type="date" required className="inp" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} />{err && <span className="mt-1 block text-xs text-red-600">{err}</span>}</Field>
        <Field label="Time (Pacific)"><select className="inp" value={f.time} onChange={e => setF({ ...f, time: e.target.value })}>{TIMES.map(t => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Notes" className="sm:col-span-2"><textarea rows={3} className="inp" value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}
