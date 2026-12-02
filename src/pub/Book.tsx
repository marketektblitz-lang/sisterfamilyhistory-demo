import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, CheckCircle2, Clock } from 'lucide-react'
import { CONSULT_TYPES } from '../lib/demo'
import { useStore, update } from '../lib/store'
import { bookConsultation } from '../lib/actions'
import { addDays, cx, fmtDate, money, today } from '../lib/util'
import { Field, useToast } from '../components/ui'

const TIMES = ['7:00 AM', '8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM']

function upcomingDays(n = 21) {
  const out: string[] = []
  let i = 1
  while (out.length < n) {
    const d = addDays(today(), i)
    const dow = new Date(d + 'T12:00:00').getDay()
    if (dow !== 0 && dow !== 6) out.push(d)
    i++
  }
  return out
}

export default function Book() {
  const s = useStore(); const toast = useToast()
  const days = useMemo(() => upcomingDays(), [])
  const [typeId, setTypeId] = useState(CONSULT_TYPES[0].id)
  const [date, setDate] = useState(days[0])
  const [time, setTime] = useState('')
  const [f, setF] = useState({ name: '', email: '', phone: '', notes: '' })
  const [done, setDone] = useState<{ date: string; time: string; type: string; id: string } | null>(null)
  const [err, setErr] = useState('')
  const typ = CONSULT_TYPES.find(t => t.id === typeId)!
  const taken = s.consultations.filter(c => c.status === 'Scheduled' && c.date === date).map(c => c.time)
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!f.name.trim()) { setErr('Please enter your name.'); return }
    if (!f.email.trim()) { setErr('Please enter your email.'); return }
    if (!time) { setErr('Please choose a time.'); return }
    let r: ReturnType<typeof bookConsultation> | undefined
    update(q => { r = bookConsultation(q, { name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), notes: f.notes, type: typ.name, date, time, duration: typ.minutes, line: typ.line }) })
    if (r && 'error' in r && r.error) { setErr(r.error); return }
    setDone({ date, time, type: typ.name, id: (r && 'consultationId' in r && r.consultationId) ? r.consultationId : '' })
    toast('Consultation booked')
  }
  if (done) return (
    <div>
      <section className="border-b border-line bg-brand-lt/50"><div className="mx-auto max-w-6xl px-4 py-12"><h1 className="font-serif text-4xl font-semibold">Consultation booked</h1></div></section>
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <CheckCircle2 className="mx-auto text-emerald-600" size={52} />
        <h2 className="mt-3 font-serif text-2xl font-semibold">You are on the calendar.</h2>
        <p className="mt-3 text-slate2">{done.type} on {fmtDate(done.date)} at {done.time} Pacific Time. Alice will follow up by email to confirm the meeting link or call. Demo only: no email is actually sent.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/intake/new" className="btn btn-primary">Share what I know</Link>
          <Link to="/" className="btn btn-ghost">Back to the home page</Link>
        </div>
      </div>
    </div>
  )
  return (
    <div>
      <section className="border-b border-line bg-brand-lt/50"><div className="mx-auto max-w-6xl px-4 py-12"><h1 className="font-serif text-4xl font-semibold">Book a consultation</h1><p className="mt-2 max-w-2xl text-lg text-slate2">Pick a conversation type, a weekday, and a time. Hours are Monday–Friday, 7am–5pm Pacific Time, matching Alice’s published schedule. This is a demo booking: it appears in the back office, and no email is sent.</p></div></section>
      <form onSubmit={submit} className="mx-auto max-w-3xl space-y-8 px-4 py-10">
        <section>
          <h2 className="font-serif text-2xl font-semibold">1. What would you like to talk about?</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">{CONSULT_TYPES.map(t => (
            <label key={t.id} className={cx('cursor-pointer rounded-xl border p-4', typeId === t.id ? 'border-brand ring-2 ring-brand/30' : 'border-line')}>
              <input type="radio" name="type" className="sr-only" checked={typeId === t.id} onChange={() => setTypeId(t.id)} />
              <div className="flex items-start justify-between gap-2"><div className="font-semibold">{t.name}</div><div className="shrink-0 text-sm font-semibold text-brand-dk">{t.price ? money(t.price) : 'No fee'}</div></div>
              <div className="mt-1 flex items-center gap-1 text-xs text-slate2"><Clock size={12} />{t.minutes} minutes</div>
              <p className="mt-2 text-sm text-slate2">{t.desc}</p>
            </label>
          ))}</div>
        </section>
        <section>
          <h2 className="font-serif text-2xl font-semibold">2. Choose a date</h2>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {days.map(d => {
              const dt = new Date(d + 'T12:00:00')
              return <button type="button" key={d} onClick={() => { setDate(d); setTime('') }} className={cx('min-w-[4.6rem] rounded-xl border px-2 py-2 text-center text-sm', date === d ? 'border-brand bg-brand-lt font-semibold' : 'border-line hover:border-brand')}>
                <div className="text-[11px] uppercase text-slate2">{dt.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                <div className="text-lg leading-tight">{dt.getDate()}</div>
                <div className="text-[11px] text-slate2">{dt.toLocaleDateString('en-US', { month: 'short' })}</div>
              </button>
            })}
          </div>
        </section>
        <section>
          <h2 className="font-serif text-2xl font-semibold">3. Choose a time</h2>
          <p className="mt-1 text-sm text-slate2">Pacific Time · {fmtDate(date)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {TIMES.map(t => {
              const busy = taken.includes(t)
              return <button type="button" key={t} disabled={busy} onClick={() => setTime(t)} className={cx('rounded-lg border px-3 py-2 text-sm', busy ? 'cursor-not-allowed border-line text-slate2/40 line-through' : time === t ? 'border-brand bg-brand-lt font-semibold' : 'border-line hover:border-brand')}>{t}{busy ? ' · booked' : ''}</button>
            })}
          </div>
        </section>
        <section className="card space-y-3 p-5">
          <h2 className="font-serif text-2xl font-semibold">4. Your details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input required className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Email"><input required type="email" className="inp" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
            <Field label="Phone (optional)"><input type="tel" className="inp" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Anything Alice should know?" className="sm:col-span-2"><textarea rows={3} className="inp" value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} placeholder="Who you hope to learn about, or a question you want to start with." /></Field>
          </div>
          {err && <p className="text-sm text-red-700">{err}</p>}
          <button className="btn btn-primary w-full py-3 text-base"><Calendar size={16} />Book {typ.name}{time ? ` · ${fmtDate(date)} at ${time}` : ''}</button>
          <p className="text-center text-xs text-slate2">You can also <Link className="underline" to="/contact">send a message</Link> if you would rather not pick a time yet.</p>
        </section>
      </form>
    </div>
  )
}
