import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { STAGES, type Lead, type LineSlug } from '../lib/types'
import { Badge, Field, Modal, PageHeader, statusTone, useToast } from '../components/ui'
import { ActivityPanel, CopyLink, LINE_NAME, clientUrl } from './shared'
import { clientLabel, logActivity } from '../lib/calc'
import { ensureIntake } from '../lib/actions'
import { fmtDate, money, today, uid } from '../lib/util'
import { LINES } from '../lib/content'

export default function Leads() {
  const s = useStore(); const [sp, setSp] = useSearchParams(); const [sel, setSel] = useState<string | null>(null)
  return (
    <div>
      <PageHeader title="Leads" sub="Every inquiry from the website lands here. Move it along as the conversation goes." actions={<button className="btn btn-primary" onClick={() => setSp({ new: '1' })}><Plus size={16} />New lead</button>} />
      <div className="grid gap-3 lg:grid-cols-5">
        {STAGES.map(st => { const list = s.leads.filter(l => l.stage === st); return (
          <section key={st} className="rounded-xl bg-white/60 p-2" aria-label={st}><div className="mb-2 flex items-center justify-between px-1"><Badge tone={statusTone(st)}>{st}</Badge><span className="text-xs text-slate2">{list.length} · {money(list.reduce((a, l) => a + l.value, 0))}</span></div>
            <div className="space-y-2">{list.map(l => { const c = s.contacts.find(x => x.id === l.contactId); return <button key={l.id} onClick={() => setSel(l.id)} className="card w-full p-3 text-left transition hover:border-brand"><div className="text-sm font-semibold">{l.title}</div><div className="text-xs text-slate2">{clientLabel(s, l.contactId)} · {LINE_NAME[l.line]}</div><div className="mt-1 flex justify-between text-xs"><span>{l.value ? money(l.value) : 'No quote yet'}</span><span className="text-slate2">{fmtDate(l.createdAt)}</span></div></button> })}{list.length === 0 && <p className="px-2 py-4 text-center text-xs text-slate2">Nothing here yet</p>}</div></section>) })}
      </div>
      {sel && <LeadModal id={sel} onClose={() => setSel(null)} />}
      {sp.get('new') && <NewLead onClose={() => setSp({})} />}
    </div>
  )
}
function LeadModal({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore(); const nav = useNavigate(); const toast = useToast(); const l = s.leads.find(x => x.id === id); const c = l ? s.contacts.find(x => x.id === l.contactId) : undefined; const cName = l ? clientLabel(s, l.contactId) : 'Former client'; const [link, setLink] = useState(false)
  if (!l) return null
  const set = (fn: (x: Lead) => void) => update(q => fn(q.leads.find(z => z.id === id)!))
  const q = s.quotes.find(x => x.id === l.quoteId)
  let intakeId = c ? s.intakes.find(i => i.contactId === c.id)?.id : undefined
  return (
    <Modal wide title={l.title} onClose={onClose} footer={<>{c && !c.archived ? <Link className="btn btn-ghost" to={`/app/clients/${c.id}`}>Open client</Link> : <span className="text-sm text-slate2">{cName}</span>}{q ? <Link className="btn btn-ghost" to="/app/quotes">View quote {q.number}</Link> : <button className="btn btn-primary" onClick={() => nav(`/app/quotes?new=1&lead=${l.id}`)}>Create quote</button>}</>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 text-sm"><div className="font-semibold">{cName}</div><div className="text-slate2">{c?.email || '—'} · {c?.phone || 'no phone'}</div><div className="text-slate2">{c?.city}</div><p className="mt-2 rounded-lg bg-mist p-3">{l.notes || 'No notes yet.'}</p></div>
        <div className="space-y-3"><Field label="Stage"><select className="inp" value={l.stage} onChange={e => { set(x => { x.stage = e.target.value as Lead['stage'] }); update(z => logActivity(z, 'lead', id, `Moved to “${e.target.value}”.`)); toast('Stage updated') }}>{STAGES.map(x => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Estimated value ($)"><input type="number" className="inp" value={l.value} onChange={e => set(x => { x.value = +e.target.value })} /></Field>
          <button className="btn btn-ghost btn-sm" onClick={() => { update(z => { if (c) { intakeId = ensureIntake(z, c.id).id; logActivity(z, 'contact', c.id, 'Family history questionnaire link prepared for the client.') } }); setLink(true) }}>Get questionnaire link</button></div>
      </div>
      <h3 className="mb-2 mt-5 font-serif text-lg font-semibold">Activity</h3><ActivityPanel entity="lead" entityId={id} />
      {link && <CopyLink title="Questionnaire link" url={clientUrl(`/intake/${intakeId || (c ? s.intakes.find(i => i.contactId === c.id)?.id : '')}`)} onClose={() => setLink(false)} body="Send this to the client. They fill in what they know and upload documents; it appears on their record." />}
    </Modal>
  )
}
function NewLead({ onClose }: { onClose: () => void }) {
  const s = useStore(); const toast = useToast(); const [f, setF] = useState({ contactId: s.contacts.find(c => !c.archived)?.id || '', name: '', email: '', title: '', line: 'research' as LineSlug, value: 0, source: 'Referral', notes: '' }); const isNew = f.contactId === 'new'
  const save = () => { update(q => { let cid = f.contactId; if (isNew) { cid = 'c' + uid(); q.contacts.push({ id: cid, name: f.name, email: f.email, phone: '', city: '', relation: '', source: f.source, notes: '', createdAt: today() }) } const id = 'l' + uid(); q.leads.unshift({ id, contactId: cid, title: f.title || `${LINE_NAME[f.line]} inquiry`, line: f.line, value: f.value, stage: 'New inquiry', source: f.source, notes: f.notes, createdAt: today() }); logActivity(q, 'lead', id, 'Lead created.') }); toast('Lead added'); onClose() }
  return (
    <Modal title="New lead" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={isNew && !f.name.trim()} onClick={save}>Add lead</button></>}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Client" className="sm:col-span-2"><select className="inp" value={f.contactId} onChange={e => setF({ ...f, contactId: e.target.value })}>{s.contacts.filter(c => !c.archived).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="new">+ New client…</option></select></Field>
        {isNew && <><Field label="Name"><input className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field><Field label="Email"><input type="email" className="inp" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field></>}
        <Field label="Title" className="sm:col-span-2"><input className="inp" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. Lineage Project: Smith line" /></Field>
        <Field label="Service"><select className="inp" value={f.line} onChange={e => setF({ ...f, line: e.target.value as LineSlug })}>{LINES.map(l => <option key={l.slug} value={l.slug}>{l.name}</option>)}</select></Field><Field label="Estimated value ($)"><input type="number" className="inp" value={f.value} onChange={e => setF({ ...f, value: +e.target.value })} /></Field>
        <Field label="Source"><select className="inp" value={f.source} onChange={e => setF({ ...f, source: e.target.value })}>{['Referral', 'Website', 'Facebook group', 'Newsletter', 'Society or event', 'Other'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Notes" className="sm:col-span-2"><textarea rows={3} className="inp" value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></Field></div>
    </Modal>
  )
}
