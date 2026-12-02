import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Search, Mail, Phone, MapPin, ClipboardList } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { Badge, Confirm, Field, Modal, PageHeader, Table, Tabs, statusTone, useToast } from '../components/ui'
import { ActivityPanel, CopyLink, clientUrl } from './shared'
import { RequestReview } from '../components/Reviews'
import { FileChip } from '../forms/Files'
import { ensureIntake } from '../lib/actions'
import { invStatus, invTotal, logActivity, quoteTotal } from '../lib/calc'
import { fmtDate, money, today, uid } from '../lib/util'
import { stepProgress } from '../forms/schema'
import type { Contact } from '../lib/types'

export default function Clients() {
  const s = useStore(); const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const [q, setQ] = useState('')
  const list = s.contacts.filter(c => !c.archived && (c.name + c.email + c.city).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  return (
    <div>
      <PageHeader title="Clients" sub="Everyone who has contacted you, with their intake, files, quotes and invoices in one place." actions={<button className="btn btn-primary" onClick={() => setSp({ new: '1' })}><Plus size={16} />New client</button>} />
      <div className="relative mb-3 max-w-sm"><Search size={16} className="absolute left-3 top-2.5 text-slate2" /><input className="inp pl-9" placeholder="Search clients" aria-label="Search clients" value={q} onChange={e => setQ(e.target.value)} /></div>
      <Table><thead className="border-b border-line"><tr><th className="th">Name</th><th className="th">Location</th><th className="th">Source</th><th className="th">Projects</th><th className="th">Intake</th><th className="th">Added</th></tr></thead>
        <tbody className="divide-y divide-line">{list.map(c => { const i = s.intakes.find(x => x.contactId === c.id); return <tr key={c.id} className="cursor-pointer hover:bg-mist/60" onClick={() => nav(`/app/clients/${c.id}`)}><td className="td"><Link to={`/app/clients/${c.id}`} className="font-semibold text-brand-dk" onClick={e => e.stopPropagation()}>{c.name}</Link><div className="text-xs text-slate2">{c.email}</div></td><td className="td">{c.city || '—'}</td><td className="td">{c.source}</td><td className="td">{s.projects.filter(p => p.contactId === c.id).length}</td><td className="td">{i ? <Badge tone={statusTone(i.status)}>{i.status}</Badge> : '—'}</td><td className="td">{fmtDate(c.createdAt)}</td></tr> })}</tbody></Table>
      {sp.get('new') && <NewClient onClose={() => setSp({})} />}
    </div>
  )
}
function NewClient({ onClose }: { onClose: () => void }) {
  const toast = useToast(); const nav = useNavigate(); const [f, setF] = useState({ name: '', email: '', phone: '', city: '', source: 'Referral', notes: '' })
  return (
    <Modal title="New client" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!f.name.trim()} onClick={() => { const id = 'c' + uid(); update(q => { q.contacts.push({ id, ...f, relation: '', createdAt: today() }); ensureIntake(q, id); logActivity(q, 'contact', id, 'Client added.') }); toast('Client added'); onClose(); nav(`/app/clients/${id}`) }}>Add client</button></>}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Name"><input className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field><Field label="Email"><input type="email" className="inp" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field><Field label="Phone"><input className="inp" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} /></Field><Field label="City and state"><input className="inp" value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></Field>
        <Field label="Source"><select className="inp" value={f.source} onChange={e => setF({ ...f, source: e.target.value })}>{['Referral', 'Website', 'Facebook group', 'Newsletter', 'Society or event', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Notes" className="sm:col-span-2"><textarea rows={3} className="inp" value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></Field></div>
    </Modal>
  )
}
const TABS = ['Overview', 'Intake & files', 'Quotes & invoices', 'Activity'] as const
export function ClientDetail() {
  const { id } = useParams(); const s = useStore(); const nav = useNavigate(); const toast = useToast(); const c = s.contacts.find(x => x.id === id); const [tab, setTab] = useState<(typeof TABS)[number]>('Overview'); const [del, setDel] = useState(false); const [link, setLink] = useState<string | null>(null); const [ask, setAsk] = useState(false)
  const [nameDraft, setNameDraft] = useState(c?.name || ''); const [nameErr, setNameErr] = useState('')
  useEffect(() => { setNameDraft(c?.name || ''); setNameErr('') }, [c?.id, c?.name])
  if (!c) return <div className="card p-8 text-center"><p>Client not found.</p><Link to="/app/clients" className="btn btn-dark mt-3">Back to clients</Link></div>
  const set = (fn: (x: Contact) => void) => update(q => fn(q.contacts.find(z => z.id === id)!))
  const intakes = s.intakes.filter(i => i.contactId === c.id); const files = s.files.filter(f => f.contactId === c.id)
  const projects = s.projects.filter(p => p.contactId === c.id); const quotes = s.quotes.filter(q => q.contactId === c.id); const invs = s.invoices.filter(i => i.contactId === c.id)
  return (
    <div>
      <PageHeader title={c.name} sub={`${c.city || 'Location not set'} · client since ${fmtDate(c.createdAt)}`} actions={<>{projects.some(x => x.status === 'Completed') && <button className="btn btn-ghost" onClick={() => setAsk(true)}>Request a review</button>}<button className="btn btn-ghost" onClick={() => nav(`/app/quotes?new=1&client=${c.id}`)}>New quote</button><button className="btn btn-primary" onClick={() => { let iid = ''; update(q => { iid = ensureIntake(q, c.id).id; logActivity(q, 'contact', c.id, 'Family history questionnaire link prepared for the client.') }); setLink(clientUrl(`/intake/${iid}`)) }}><ClipboardList size={16} />Send questionnaire</button></>} />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'Overview' && <div className="grid gap-4 lg:grid-cols-3"><div className="card space-y-3 p-4 lg:col-span-2"><div className="grid gap-3 sm:grid-cols-2"><Field label="Name"><input className="inp" value={nameDraft} onChange={e => { const v = e.target.value; setNameDraft(v); if (!v.trim()) { setNameErr('Enter a name'); return } setNameErr(''); set(x => { x.name = v }) }} onBlur={() => { if (!nameDraft.trim()) { setNameDraft(c.name); setNameErr('Name can’t be blank') } }} />{nameErr && <span className="mt-1 block text-xs text-red-600">{nameErr}</span>}</Field><Field label="Email"><input className="inp" value={c.email} onChange={e => set(x => { x.email = e.target.value })} /></Field><Field label="Phone"><input className="inp" value={c.phone} onChange={e => set(x => { x.phone = e.target.value })} /></Field><Field label="City and state"><input className="inp" value={c.city} onChange={e => set(x => { x.city = e.target.value })} /></Field><Field label="Relationship to subject"><input className="inp" value={c.relation} onChange={e => set(x => { x.relation = e.target.value })} /></Field><Field label="Source"><input className="inp" value={c.source} onChange={e => set(x => { x.source = e.target.value })} /></Field></div><Field label="Notes"><textarea rows={4} className="inp" value={c.notes} onChange={e => set(x => { x.notes = e.target.value })} /></Field><p className="text-xs text-slate2">Changes save automatically.</p>
        <button className="btn btn-ghost btn-sm" onClick={() => setDel(true)}>Delete client</button></div>
        <div className="space-y-3"><div className="card space-y-2 p-4 text-sm"><div className="flex items-center gap-2"><Mail size={15} />{c.email || '—'}</div><div className="flex items-center gap-2"><Phone size={15} />{c.phone || '—'}</div><div className="flex items-center gap-2"><MapPin size={15} />{c.city || '—'}</div>{c.newsletter && <Badge tone="blue">Newsletter subscriber</Badge>}</div>
          <div className="card p-4 text-sm"><h3 className="mb-2 font-semibold">Projects</h3>{projects.map(p => <Link key={p.id} to={`/app/projects/${p.id}`} className="flex items-center justify-between border-t border-line py-2 first:border-0"><span>{p.name}</span><Badge tone={statusTone(p.status)}>{p.status}</Badge></Link>)}{projects.length === 0 && <p className="text-slate2">No projects yet.</p>}</div></div></div>}
      {tab === 'Intake & files' && <div className="space-y-4">{intakes.map(i => <div key={i.id} className="card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-semibold">Family history questionnaire</div><div className="text-sm text-slate2">{stepProgress(i.answers, i.persons)}% answered · {i.persons.filter(p => p.given || p.surname).length} people · updated {fmtDate(i.updatedAt)}</div></div><div className="flex items-center gap-2"><Badge tone={statusTone(i.status)}>{i.status}</Badge><button className="btn btn-ghost btn-sm" onClick={() => setLink(clientUrl(`/intake/${i.id}`))}>Client link</button><Link to={i.projectId ? `/app/projects/${i.projectId}?tab=Intake` : `/app/forms/${i.id}`} className="btn btn-dark btn-sm">Open answers</Link></div></div></div>)}
        {intakes.length === 0 && <div className="card p-6 text-center text-sm text-slate2">No questionnaire yet. <button className="font-semibold text-brand-dk underline" onClick={() => { update(q => ensureIntake(q, c.id)); toast('Questionnaire created') }}>Create one</button></div>}
        <div className="card p-4"><h3 className="mb-2 font-semibold">Uploaded files ({files.length})</h3>{files.length ? <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{files.map(f => <FileChip key={f.id} f={f} />)}</ul> : <p className="text-sm text-slate2">Files the client uploads on the questionnaire appear here.</p>}</div></div>}
      {tab === 'Quotes & invoices' && <div className="grid gap-4 lg:grid-cols-2"><div className="card p-4"><h3 className="mb-2 font-semibold">Quotes</h3>{quotes.map(q => <Link key={q.id} to={`/app/quotes/${q.id}`} className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm first:border-0"><span>{q.number} · {q.title}</span><span className="flex items-center gap-2">{money(quoteTotal(q))}<Badge tone={statusTone(q.status)}>{q.status}</Badge></span></Link>)}{quotes.length === 0 && <p className="text-sm text-slate2">No quotes yet.</p>}</div>
        <div className="card p-4"><h3 className="mb-2 font-semibold">Invoices</h3>{invs.map(i => <Link key={i.id} to={`/app/invoices/${i.id}`} className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm first:border-0"><span>{i.number} · {i.label.slice(0, 36)}</span><span className="flex items-center gap-2">{money(invTotal(i))}<Badge tone={statusTone(invStatus(i))}>{invStatus(i)}</Badge></span></Link>)}{invs.length === 0 && <p className="text-sm text-slate2">No invoices yet.</p>}</div></div>}
      {tab === 'Activity' && <div className="card p-4"><ActivityPanel entity="contact" entityId={c.id} /></div>}
      {del && <Confirm title="Delete client?" body="This removes the client and their leads, questionnaire answers and files from the demo. Projects and invoices are kept." confirmLabel="Delete client" onClose={() => setDel(false)} onConfirm={() => { update(q => { const x = q.contacts.find(z => z.id === c.id); if (x) x.archived = true; q.leads = q.leads.filter(z => z.contactId !== c.id); q.intakes = q.intakes.filter(z => z.contactId !== c.id || z.projectId); q.files = q.files.filter(z => z.contactId !== c.id) }); toast('Client deleted'); nav('/app/clients') }} />}
      {ask && <RequestReview contactId={c.id} projectId={projects.find(x => x.status === 'Completed')?.id} onClose={() => setAsk(false)} />}
      {link && <CopyLink title="Questionnaire link" url={link} onClose={() => setLink(null)} body="Send this link to the client. They fill in what they know and upload documents; it appears on their record." />}
    </div>
  )
}
