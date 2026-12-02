import { Link, useNavigate } from 'react-router-dom'
import { useStore, update } from '../lib/store'
import { Badge, PageHeader, Stat, statusTone, useToast } from '../components/ui'
import { hoursUsed, invStatus, invTotal, quoteTotal } from '../lib/calc'
import { convertQuote } from '../lib/actions'
import { fmtDate, fmtShort, money, today } from '../lib/util'
import { ReportCard } from './Report'

export default function Dashboard() {
  const s = useStore(); const nav = useNavigate(); const toast = useToast()
  const open = s.leads.filter(l => l.stage === 'New inquiry' || l.stage === 'Consultation booked').length
  const awaiting = s.quotes.filter(q => q.status === 'Sent' || q.status === 'Viewed')
  const toConvert = s.quotes.filter(q => q.status === 'Accepted' && !q.projectId)
  const active = s.projects.filter(p => p.status === 'Active')
  const newIntakes = s.intakes.filter(i => i.status === 'Submitted').sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
  const outstanding = s.invoices.filter(i => ['Sent', 'Overdue'].includes(invStatus(i))).reduce((a, i) => a + invTotal(i), 0)
  const tasks = s.projects.flatMap(p => p.tasks.filter(t => !t.done).map(t => ({ ...t, p }))).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6)
  return (
    <div>
      <PageHeader title={`Good afternoon, ${s.settings.userName.split(' ')[0]}`} sub="Here is what needs you today." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="New inquiries" value={open} sub="to reply to" onClick={() => nav('/app/leads')} /><Stat label="Quotes awaiting" value={awaiting.length} sub={money(awaiting.reduce((a, q) => a + quoteTotal(q), 0))} onClick={() => nav('/app/quotes')} />
        <Stat label="Active projects" value={active.length} sub={`${active.reduce((a, p) => a + hoursUsed(p), 0).toFixed(0)} hours logged`} onClick={() => nav('/app/projects')} /><Stat label="Intakes received" value={newIntakes.length} sub={`${s.intakes.filter(i => i.status === 'In progress').length} in progress`} onClick={() => nav('/app/forms')} /><Stat label="Outstanding" value={money(outstanding)} sub="unpaid invoices" onClick={() => nav('/app/invoices')} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {toConvert.length > 0 && <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Accepted quotes ready to start</h2>{toConvert.map(q => { const c = s.contacts.find(x => x.id === q.contactId)!; return <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-2.5 text-sm first:border-0"><div><b>{c.name}</b> · {q.title}<div className="text-xs text-slate2">Signed {fmtDate(q.acceptedAt)} · {money(quoteTotal(q))}</div></div><button className="btn btn-primary btn-sm" onClick={() => { let r: ReturnType<typeof convertQuote>; update(x => { r = convertQuote(x, q.id) }); toast('Project and retainer invoice created'); if (r!) nav(`/app/projects/${r!.projectId}`) }}>Create project & invoice</button></div> })}</div>}
          <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Recent intake submissions</h2>{newIntakes.slice(0, 4).map(i => { const c = s.contacts.find(x => x.id === i.contactId); const nf = s.files.filter(f => f.intakeId === i.id).length; return <Link key={i.id} to={i.projectId ? `/app/projects/${i.projectId}?tab=Intake` : '/app/forms'} className="flex items-center justify-between gap-2 border-t border-line py-2.5 text-sm first:border-0 hover:bg-mist"><div><b>{c?.name}</b><div className="text-xs text-slate2">{i.persons.filter(p => p.given || p.surname).length} people · {nf} files · {fmtDate(i.submittedAt)}</div></div><Badge tone="green">Submitted</Badge></Link> })}</div>
          <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Active projects</h2>{active.map(p => { const c = s.contacts.find(x => x.id === p.contactId); return <Link key={p.id} to={`/app/projects/${p.id}`} className="flex items-center justify-between gap-2 border-t border-line py-2.5 text-sm first:border-0 hover:bg-mist"><div><b>{p.name}</b><div className="text-xs text-slate2">{c?.name} · due {fmtShort(p.due)}</div></div><Badge tone="brand">{p.stage}</Badge></Link> })}</div>
        </div>
        <div className="space-y-4">
          <div className="card p-4"><h2 className="mb-2 flex items-center justify-between font-serif text-lg font-semibold">Upcoming consultations<Link to="/app/consultations" className="text-sm font-semibold text-brand-dk no-underline">Calendar</Link></h2>
            {s.consultations.filter(c => c.status === 'Scheduled' && c.date >= today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4).map(c => { const cl = s.contacts.find(x => x.id === c.contactId); return <Link key={c.id} to="/app/consultations" className="block border-t border-line py-2 text-sm first:border-0 hover:bg-mist"><div className="font-medium">{cl?.name} · {c.type}</div><div className="text-xs text-slate2">{fmtDate(c.date)} · {c.time} PT</div></Link> })}
            {s.consultations.filter(c => c.status === 'Scheduled' && c.date >= today()).length === 0 && <p className="text-sm text-slate2">No upcoming consultations.</p>}
          </div>
          {s.projects.some(p => p.id === 'p4') && <ReportCard projectId="p4" />}
          <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Upcoming tasks</h2>{tasks.map(t => <Link key={t.id} to={`/app/projects/${t.p.id}`} className="block border-t border-line py-2 text-sm first:border-0 hover:bg-mist"><div>{t.title}</div><div className={`text-xs ${t.due < today() ? 'text-red-600' : 'text-slate2'}`}>{t.p.code} · {fmtShort(t.due)}</div></Link>)}</div>
          <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Recent activity</h2><ul className="space-y-2.5">{s.activity.slice(0, 6).map(a => <li key={a.id} className="text-sm"><div className="line-clamp-2">{a.text}</div><div className="text-xs text-slate2">{a.by} · {fmtDate(a.date)}</div></li>)}</ul></div>
          <div className="card p-4 text-sm"><h2 className="mb-2 font-serif text-lg font-semibold">Pipeline</h2>{['New inquiry', 'Consultation booked', 'Quote sent', 'Accepted'].map(st => <div key={st} className="flex items-center justify-between py-1"><Badge tone={statusTone(st)}>{st}</Badge><span>{s.leads.filter(l => l.stage === st).length}</span></div>)}</div>
        </div>
      </div>
    </div>
  )
}
