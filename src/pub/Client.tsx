import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, Download, Lock, FileText, Check } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { Logo } from './Layout'
import { Badge, Field, Progress, statusTone, useToast } from '../components/ui'
import { IntakeForm } from '../forms/IntakeForm'
import { Files, FileChip } from '../forms/Files'
import { Pedigree } from '../components/Pedigree'
import { clientLabel, hoursPct, hoursUsed, invStatus, invTotal, logActivity, quoteDeposit, quoteTotal, subtotal, lineTotal, unitLabel } from '../lib/calc'
import { makeDeliverable } from '../lib/export'
import { fmtDate, money2, today } from '../lib/util'
import { RESEARCH_STAGES } from '../lib/types'
import { stepProgress } from '../forms/schema'
import { resumeOrCreateIntake, rememberOpenIntake } from '../lib/actions'

export const Shell = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="min-h-screen bg-mist"><header className="border-b border-line bg-white"><div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3"><Link to="/"><Logo /></Link><span className="text-sm text-slate2">{right}</span></div></header><main className="mx-auto max-w-4xl p-4 sm:py-8">{children}</main></div>
)
const NotFound = ({ what }: { what: string }) => <Shell><div className="card p-8 text-center"><h1 className="font-serif text-2xl font-semibold">{what} not found</h1><p className="mt-2 text-sm text-slate2">This link may be out of date.</p><Link to="/" className="btn btn-primary mt-4">Go to the website</Link></div></Shell>

export function IntakePage() {
  const { id } = useParams(); const s = useStore(); const nav = useNavigate()
  useEffect(() => { if (id === 'new') { let nid = ''; update(q => { nid = resumeOrCreateIntake(q) }); nav(`/intake/${nid}`, { replace: true }) } }, [id, nav])
  const i = id && id !== 'new' ? s.intakes.find(x => x.id === id) : undefined
  useEffect(() => { if (i && i.status !== 'Submitted' && !i.contactId) rememberOpenIntake(i.id, i.status) }, [i?.id, i?.status, i?.contactId])
  if (id === 'new') return <Shell><p className="p-8 text-center text-slate2">Opening your questionnaire…</p></Shell>
  if (!i) return <NotFound what="Questionnaire" />
  const label = clientLabel(s, i.contactId)
  const assigned = i.contactId && s.contacts.some(x => x.id === i.contactId && !x.archived)
  return (
    <Shell right={assigned ? `For ${label}` : 'Family history questionnaire'}>
      <div className="mb-4 rounded-xl border border-brand/40 bg-brand-lt p-4 text-sm"><b className="font-serif text-lg">Share what you know about your family.</b><p className="mt-1">Every question is optional. Fill in what you know, use approximate dates like “abt 1890”, and upload any photos or documents you have. Your answers save automatically as you type.</p></div>
      <IntakeForm intakeId={i.id} by={assigned ? label : 'Client'} />
    </Shell>
  )
}

export function QuoteView() {
  const { id } = useParams(); const s = useStore(); const toast = useToast(); const q = s.quotes.find(x => x.id === id)
  const [name, setName] = useState(''); const [agree, setAgree] = useState(false); const [declining, setDeclining] = useState(false); const [reason, setReason] = useState('')
  useEffect(() => { if (q && q.status === 'Sent') update(x => { const z = x.quotes.find(y => y.id === q.id)!; z.status = 'Viewed'; logActivity(x, 'quote', z.id, 'Client viewed the quote.', 'system', 'Client') }) }, [q?.id])
  if (!q || q.status === 'Draft') return <NotFound what="Quote" />
  const cName = clientLabel(s, q.contactId); const sub = subtotal(q.items); const tot = quoteTotal(q); const proj = q.projectId ? s.projects.find(p => p.id === q.projectId) : undefined; const inv = q.invoiceId ? s.invoices.find(i => i.id === q.invoiceId) : undefined
  const accept = () => { update(x => { const z = x.quotes.find(y => y.id === q.id)!; z.status = 'Accepted'; z.acceptedAt = today(); z.signedBy = name; const l = x.leads.find(y => y.id === z.leadId); if (l) { l.stage = 'Accepted'; l.value = quoteTotal(z) } logActivity(x, 'quote', z.id, `Accepted online and signed by ${name}.`, 'system', name); logActivity(x, 'contact', z.contactId, `Quote ${z.number} accepted online and signed by ${name}.`, 'system', name) }); toast('Quote accepted. Thank you!') }
  const decline = () => { update(x => { const z = x.quotes.find(y => y.id === q.id)!; z.status = 'Declined'; z.declineReason = reason; const l = x.leads.find(y => y.id === z.leadId); if (l) l.stage = 'Lost'; logActivity(x, 'quote', z.id, `Declined by client${reason ? ': ' + reason : ''}.`, 'system', 'Client'); logActivity(x, 'contact', z.contactId, `Quote ${z.number} declined${reason ? ': ' + reason : ''}.`, 'system', 'Client') }); setDeclining(false) }
  const intakeId = s.intakes.find(x => x.contactId === q.contactId)?.id || 'new'
  return (
    <Shell right={<Badge tone={statusTone(q.status)}>{q.status}</Badge>}>
      <div className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-xs font-semibold uppercase text-slate2">Quote {q.number}</div><h1 className="font-serif text-2xl font-semibold">{q.title}</h1><p className="text-sm text-slate2">Prepared for {cName} · {fmtDate(q.createdAt)} · valid until {fmtDate(q.validUntil)}</p></div><div className="text-right"><div className="text-xs uppercase text-slate2">Total</div><div className="font-serif text-3xl font-semibold">{money2(tot)}</div></div></div>
        <h2 className="mt-5 font-serif text-lg font-semibold">What I will do</h2><p className="text-sm text-slate2">{q.scope}</p>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[460px] text-sm"><thead className="border-b border-line"><tr><th className="th">Item</th><th className="th text-right">Qty</th><th className="th text-right">Price</th><th className="th text-right">Amount</th></tr></thead>
          <tbody className="divide-y divide-line">{q.items.map(i => <tr key={i.id}><td className="td">{i.desc}<div className="text-xs text-slate2">{unitLabel(i.unit)}</div></td><td className="td text-right">{i.qty}</td><td className="td text-right">{money2(i.price)}</td><td className="td text-right font-medium">{money2(lineTotal(i))}</td></tr>)}</tbody></table></div>
        <div className="mt-2 space-y-0.5 text-right text-sm">{q.discountPct > 0 && <><div>Subtotal {money2(sub)}</div><div>Discount ({q.discountPct}%) −{money2(sub - tot)}</div></>}<div className="font-semibold">Total {money2(tot)}</div><div className="text-slate2">Retainer to begin ({q.depositPct}%): {money2(quoteDeposit(q))}</div></div>
        <div className="mt-5 grid gap-5 text-sm md:grid-cols-2"><div><h2 className="font-serif text-lg font-semibold">You will receive</h2><ul className="mt-1 space-y-1">{q.deliverables.map(d => <li key={d} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-brand-dk" />{d}</li>)}</ul><p className="mt-2 text-slate2">Hours authorized: {q.hoursAuthorized}. {q.timeline}</p></div>
          <div><h2 className="font-serif text-lg font-semibold">Terms</h2><p className="mt-1 text-xs text-slate2">{q.terms}</p></div></div>
        {q.notes && <p className="mt-4 rounded-lg bg-mist p-3 text-sm">{q.notes}</p>}
        <div className="mt-6 border-t border-line pt-5">
          {q.status === 'Accepted' ? <div className="text-center"><CheckCircle2 className="mx-auto text-emerald-600" size={42} /><h2 className="mt-2 font-serif text-xl font-semibold">Accepted and signed by {q.signedBy}</h2><p className="text-sm text-slate2">{fmtDate(q.acceptedAt)}. Thank you! Alice will set up your project and retainer invoice.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">{inv && inv.status !== 'Paid' && <Link to={`/pay/${inv.id}`} className="btn btn-primary">Pay retainer {money2(invTotal(inv))}</Link>}{proj && <Link to={`/portal/${proj.id}`} className="btn btn-ghost">Open my project page</Link>}<Link to={`/intake/${intakeId}`} className="btn btn-ghost">Share what I know</Link></div></div>
          : q.status === 'Declined' ? <p className="text-center text-sm text-slate2">You declined this quote. Reply to Alice any time if you would like it changed.</p>
          : declining ? <div className="space-y-3"><Field label="Anything you would like to tell Alice? (optional)"><textarea rows={3} className="inp" value={reason} onChange={e => setReason(e.target.value)} /></Field><div className="flex gap-2"><button className="btn btn-dark" onClick={decline}>Decline quote</button><button className="btn btn-ghost" onClick={() => setDeclining(false)}>Cancel</button></div></div>
          : <div className="space-y-3"><h2 className="font-serif text-lg font-semibold">Accept this quote</h2><Field label="Type your full name to sign"><input className="inp" value={name} onChange={e => setName(e.target.value)} placeholder={cName} /></Field>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#f07800]" checked={agree} onChange={e => setAgree(e.target.checked)} />I have read the scope, fees and terms and agree to proceed.</label>
            <div className="flex flex-wrap gap-2"><button className="btn btn-primary" disabled={!name.trim() || !agree} onClick={accept}>Accept quote</button><button className="btn btn-ghost" onClick={() => setDeclining(true)}>Decline</button></div></div>}
        </div>
      </div>
    </Shell>
  )
}

export function Pay() {
  const { id } = useParams(); const s = useStore(); const toast = useToast(); const i = s.invoices.find(x => x.id === id); const [m, setM] = useState<'card' | 'ach'>('card'); const [done, setDone] = useState(false)
  const [f, setF] = useState({ name: '', card: '4242 4242 4242 4242', exp: '12/30', cvc: '123', routing: '110000000', account: '000123456789' })
  if (!i || i.status === 'Draft') return <NotFound what="Invoice" />
  const cName = clientLabel(s, i.contactId); const pay = s.settings.payments; const paid = i.status === 'Paid'
  const submit = (e: React.FormEvent) => { e.preventDefault(); const method = m === 'card' ? `Card (${pay.provider === 'ACH only' ? 'Stripe' : pay.provider})` : 'ACH'; update(q => { const x = q.invoices.find(z => z.id === i.id)!; x.status = 'Paid'; x.paidDate = today(); x.method = method; logActivity(q, 'invoice', x.id, `Paid online via ${method}.`, 'system', cName); logActivity(q, 'contact', x.contactId, `Invoice ${x.number} paid online via ${method}.`, 'system', cName); const p = q.projects.find(z => z.id === x.projectId); if (p && /retainer/i.test(x.label)) p.onboarding.retainer = true }); setDone(true); toast('Payment received (demo)') }
  const showCard = pay.acceptCard && pay.provider !== 'ACH only'; const showAch = pay.acceptAch
  return (
    <Shell right={<span className="flex items-center gap-1"><Lock size={14} />Secure payment · {pay.provider} · {pay.mode} mode</span>}>
      <div className="grid gap-5 md:grid-cols-5">
        <section className="card p-5 md:col-span-2"><div className="text-xs uppercase text-slate2">Invoice</div><div className="font-serif text-xl font-semibold">{i.number}</div><div className="mt-3 text-sm text-slate2">{i.label}<br />{cName}</div><div className="mt-4 text-xs uppercase text-slate2">Amount due</div><div className="font-serif text-3xl font-semibold">{money2(invTotal(i))}</div><div className="mt-2 text-sm text-slate2">Due {fmtDate(i.due)}</div><div className="mt-2"><Badge tone={statusTone(invStatus(i))}>{invStatus(i)}</Badge></div></section>
        <section className="card p-5 md:col-span-3">{paid || done ? <div className="py-6 text-center"><CheckCircle2 className="mx-auto text-emerald-600" size={44} /><h1 className="mt-3 font-serif text-2xl font-semibold">Thank you. Payment received</h1><p className="mt-2 text-sm text-slate2">{money2(invTotal(i))} paid {fmtDate(i.paidDate || today())} via {i.method}. A receipt would be emailed in production.</p>{i.projectId && <Link to={`/portal/${i.projectId}`} className="btn btn-primary mt-4">Back to my project</Link>}</div> : <>
          <h1 className="font-serif text-xl font-semibold">Pay this invoice</h1>
          <div className="my-4 flex gap-2">{showCard && <button type="button" onClick={() => setM('card')} className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${m === 'card' ? 'border-brand bg-brand-lt' : 'border-line'}`}>Card</button>}{showAch && <button type="button" onClick={() => setM('ach')} className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${m === 'ach' || !showCard ? 'border-brand bg-brand-lt' : 'border-line'}`}>Bank transfer (ACH)</button>}</div>
          <form onSubmit={submit} className="space-y-3">
            {(m === 'card' && showCard) ? <><Field label="Name on card"><input required className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field><Field label="Card number"><input required className="inp font-mono" value={f.card} onChange={e => setF({ ...f, card: e.target.value })} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Expiry"><input required className="inp" value={f.exp} onChange={e => setF({ ...f, exp: e.target.value })} /></Field><Field label="CVC"><input required className="inp" value={f.cvc} onChange={e => setF({ ...f, cvc: e.target.value })} /></Field></div></>
              : showAch ? <><Field label="Routing number"><input required className="inp font-mono" value={f.routing} onChange={e => setF({ ...f, routing: e.target.value })} /></Field><Field label="Account number"><input required className="inp font-mono" value={f.account} onChange={e => setF({ ...f, account: e.target.value })} /></Field></> : <p className="text-sm text-slate2">Online payment is not enabled. Please contact Alice to arrange payment.</p>}
            {(showCard || showAch) && <button className="btn btn-primary w-full py-2.5">{m === 'card' && showCard ? `Pay ${money2(invTotal(i))}` : `Authorize ${money2(invTotal(i))} bank payment`}</button>}
            <p className="text-center text-xs text-slate2">Demo mode. No card or bank account is charged.</p></form></>}</section></div>
    </Shell>
  )
}

export function Portal() {
  const { id } = useParams(); const s = useStore(); const nav = useNavigate(); const p = s.projects.find(x => x.id === id)
  if (!p || !s.settings.portal.enabled) return <NotFound what="Project page" />
  const cName = clientLabel(s, p.contactId); const i = s.intakes.find(x => x.id === p.intakeId); const set = s.settings.portal
  const stageIdx = RESEARCH_STAGES.indexOf(p.stage); const files = s.files.filter(f => f.intakeId === p.intakeId); const invs = s.invoices.filter(x => x.projectId === p.id && x.status !== 'Draft'); const qts = s.quotes.filter(x => x.id === p.quoteId)
  return (
    <Shell right={`Welcome, ${cName.split('·').pop()?.trim().split(' ')[0] || 'there'}`}>
      <div className="space-y-5">
        <div className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><h1 className="font-serif text-2xl font-semibold">{p.name}</h1><p className="text-sm text-slate2">Your private project page with Sister Family History</p></div><Badge tone={statusTone(p.status)}>{p.status}</Badge></div>
          <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-6">{RESEARCH_STAGES.map((st, n) => <li key={st} className={`rounded-lg px-2 py-2 text-center text-xs font-medium ${n < stageIdx ? 'bg-emerald-50 text-emerald-700' : n === stageIdx ? 'bg-brand text-ink' : 'bg-mist text-slate2'}`}>{n < stageIdx && '✓ '}{st}</li>)}</ol>
          <div className="mt-4 flex items-center gap-3 text-sm"><span className="w-40 shrink-0 text-slate2">Research hours</span><Progress pct={hoursPct(p)} /><span className="w-24 shrink-0 text-right">{hoursUsed(p).toFixed(1)} / {p.hoursAuthorized}</span></div></div>
        {i && <div className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-serif text-lg font-semibold">Family history questionnaire</h2><p className="text-sm text-slate2">{i.status === 'Submitted' ? 'Submitted. You can add more at any time.' : 'Fill in what you know. It saves as you go.'} · {stepProgress(i.answers, i.persons)}% answered</p></div><Link to={`/intake/${i.id}`} className="btn btn-primary">{i.status === 'Submitted' ? 'Add or update' : 'Continue'}</Link></div></div>}
        <div className="card p-5"><h2 className="font-serif text-lg font-semibold">What we’re researching</h2><ul className="mt-2 space-y-1.5 text-sm">{p.objectives.map(o => <li key={o.id} className="flex items-start justify-between gap-3"><span>{o.text}</span><Badge tone={statusTone(o.status)}>{o.status}</Badge></li>)}</ul></div>
        {set.showTree && i && <div className="card p-5"><div className="mb-2 flex items-center justify-between gap-2"><h2 className="font-serif text-lg font-semibold">Your family tree</h2><Link to={`/intake/${i.id}`} className="btn btn-ghost btn-sm">Add a person</Link></div><Pedigree intake={i} onAdd={() => nav(`/intake/${i.id}`)} /></div>}
        <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Deliverables</h2><ul className="mt-2 divide-y divide-line text-sm">{p.deliverables.map(d => <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><div><div className="font-medium">{d.title}</div><div className="text-xs text-slate2">{d.type} · due {fmtDate(d.due)}</div></div><div className="flex items-center gap-2"><Badge tone={statusTone(d.status)}>{d.status}</Badge>{(d.status === 'Delivered' || d.status === 'Ready for review') && <button className="btn btn-ghost btn-sm" onClick={() => makeDeliverable(s, p, d)}><Download size={13} />Download</button>}</div></li>)}</ul></div>
        {set.showFiles && i && <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Your documents and photos</h2><p className="mb-2 text-sm text-slate2">Everything you upload is visible to Alice on your project.</p>{files.length > 0 && <ul className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">{files.map(f => <FileChip key={f.id} f={f} />)}</ul>}<Files intakeId={i.id} field="rec.files" by={cName} /></div>}
        {set.showInvoices && (invs.length > 0 || qts.length > 0) && <div className="card p-5"><h2 className="font-serif text-lg font-semibold">Quotes and invoices</h2><ul className="mt-2 divide-y divide-line text-sm">{qts.map(q => <li key={q.id} className="flex items-center justify-between gap-2 py-2.5"><span><FileText size={14} className="mr-1 inline" />Quote {q.number} · {money2(quoteTotal(q))}</span><Link to={`/q/${q.id}`} className="btn btn-ghost btn-sm">View</Link></li>)}{invs.map(v => <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span>{v.number} · {v.label} · {money2(invTotal(v))}</span><span className="flex items-center gap-2"><Badge tone={statusTone(invStatus(v))}>{invStatus(v)}</Badge>{v.status !== 'Paid' && <Link to={`/pay/${v.id}`} className="btn btn-primary btn-sm">Pay</Link>}</span></li>)}</ul></div>}
      </div>
    </Shell>
  )
}
