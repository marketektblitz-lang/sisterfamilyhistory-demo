import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { Badge, Confirm, Field, Modal, PageHeader, Table, Tabs, statusTone, useToast } from '../components/ui'
import { CopyLink, clientUrl } from './shared'
import { IntakeForm } from '../forms/IntakeForm'
import { STEPS, stepProgress } from '../forms/schema'
import { ensureIntake } from '../lib/actions'
import { intakeDisplayName, intakeFiles, logActivity } from '../lib/calc'
import { fmtDate } from '../lib/util'
import { filled } from '../lib/genea'

const TABS = ['Submissions', 'Form library'] as const
export default function Forms() {
  const s = useStore(); const toast = useToast(); const [sp, setSp] = useSearchParams(); const [tab, setTab] = useState<(typeof TABS)[number]>('Submissions'); const [link, setLink] = useState<string | null>(null); const [del, setDel] = useState<string | null>(null)
  const active = s.contacts.filter(c => !c.archived)
  const [cid, setCid] = useState(active[0]?.id || '')
  return (
    <div>
      <PageHeader title="Intake forms" sub="The family history questionnaire clients fill in from a link. Every question is optional; answers and uploads appear on the client and project record." actions={<button className="btn btn-primary" onClick={() => setSp({ new: '1' })}><Plus size={16} />New intake form</button>} />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === 'Submissions' && <Table><thead className="border-b border-line"><tr><th className="th">Client</th><th className="th">Status</th><th className="th">Answered</th><th className="th">People</th><th className="th">Files</th><th className="th">Updated</th><th className="th text-right">Actions</th></tr></thead>
        <tbody className="divide-y divide-line">{[...s.intakes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(i => { const c = s.contacts.find(x => x.id === i.contactId && !x.archived); const label = intakeDisplayName(s, i); return <tr key={i.id}><td className="td"><div className="font-semibold">{c ? <Link to={`/app/clients/${c.id}`} className="text-brand-dk underline">{label}</Link> : label}</div><div className="text-xs text-slate2">{i.projectId ? s.projects.find(p => p.id === i.projectId)?.code : 'No project yet'}</div></td><td className="td"><Badge tone={statusTone(i.status)}>{i.status}</Badge></td><td className="td">{stepProgress(i.answers, i.persons)}%</td><td className="td">{i.persons.filter(filled).length}</td><td className="td">{intakeFiles(s, i.id).length}</td><td className="td">{fmtDate(i.updatedAt)}</td>
          <td className="td"><div className="flex flex-wrap justify-end gap-1.5"><Link to={`/app/forms/${i.id}`} className="btn btn-dark btn-sm">Open</Link><button className="btn btn-ghost btn-sm" onClick={() => setLink(clientUrl(`/intake/${i.id}`))}>Link</button>{i.status !== 'Submitted' && (c?.email ? <button className="btn btn-ghost btn-sm" onClick={() => { update(q => logActivity(q, 'contact', i.contactId, 'Reminder sent to complete the family history questionnaire.', 'email')); toast(`Reminder sent to ${c.name} (demo)`) }}>Remind</button> : <button type="button" className="btn btn-ghost btn-sm" disabled title={c ? 'This client has no email address' : 'Link this questionnaire to a client before sending a reminder'}>Remind</button>)}<button className="btn btn-ghost btn-sm" onClick={() => setDel(i.id)}>Delete</button></div></td></tr> })}</tbody></Table>}
      {tab === 'Form library' && <div className="grid gap-4 lg:grid-cols-3"><div className="card p-4 lg:col-span-2"><h2 className="font-serif text-lg font-semibold">Family history questionnaire</h2><p className="mb-3 text-sm text-slate2">Built around what professional genealogists collect at intake: one focus person and research question, what the client knows with sources, documents, DNA, prior research, scope, sensitive context, budget and consent.</p>
        <ol className="space-y-1.5 text-sm">{STEPS.map((st, n) => <li key={st.id} className="flex gap-2"><span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-lt text-xs font-semibold">{n + 1}</span><span><b>{st.title}</b> <span className="text-slate2">{st.intro.split('.')[0]}.</span></span></li>)}</ol>
        <div className="mt-4 flex flex-wrap gap-2"><Link to="/intake/new" className="btn btn-ghost">Preview as client</Link><button className="btn btn-primary" onClick={() => setSp({ new: '1' })}>Send to a client</button></div></div>
        <div className="space-y-4"><div className="card p-4 text-sm"><h3 className="font-semibold">Add another person</h3><p className="mt-1 text-slate2">A per-ancestor form: relationship, names including maiden and aliases, birth, marriage and death, religion, occupation, military, immigration, residences, notes and files. It is available from every step of the questionnaire and from the family tree.</p></div>
          <div className="card p-4 text-sm"><h3 className="font-semibold">How answers are used</h3><ul className="mt-1 list-disc space-y-1 pl-5 text-slate2"><li>Contact and goals fill the client record</li><li>People build the pedigree chart, family group sheets, timeline and GEDCOM</li><li>Uploads appear under Files on the client and project</li><li>The research question becomes the first research objective</li></ul></div></div></div>}
      {sp.get('new') && <Modal title="Send a questionnaire" onClose={() => setSp({})} footer={<><button className="btn btn-ghost" onClick={() => setSp({})}>Cancel</button><button className="btn btn-primary" disabled={!cid} onClick={() => { let iid = ''; update(q => { iid = ensureIntake(q, cid).id; logActivity(q, 'contact', cid, 'Family history questionnaire link prepared for the client.') }); setSp({}); setLink(clientUrl(`/intake/${iid}`)) }}>Get link</button></>}>
        <Field label="Client"><select className="inp" value={cid} onChange={e => setCid(e.target.value)}>{active.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><p className="mt-3 text-sm text-slate2">The client opens the link, fills in what they know, uploads documents, and submits. You are notified and the answers appear on their record.</p></Modal>}
      {link && <CopyLink title="Questionnaire link" url={link} onClose={() => setLink(null)} body="Send this link to the client. No login needed." />}
      {del && <Confirm title="Delete this intake?" body="The answers, people and uploaded files for this intake are removed." confirmLabel="Delete" onClose={() => setDel(null)} onConfirm={() => { update(q => { q.intakes = q.intakes.filter(x => x.id !== del); q.files = q.files.filter(x => x.intakeId !== del); q.projects.forEach(p => { if (p.intakeId === del) p.intakeId = undefined }) }); toast('Intake deleted') }} />}
    </div>
  )
}
export function FormDetail() {
  const { id } = useParams(); const s = useStore(); const i = s.intakes.find(x => x.id === id); const [link, setLink] = useState(false)
  if (!i) return <div className="card p-8 text-center"><p>Intake not found.</p><Link to="/app/forms" className="btn btn-dark mt-3">Back</Link></div>
  const c = s.contacts.find(x => x.id === i.contactId); const p = s.projects.find(x => x.id === i.projectId); const label = intakeDisplayName(s, i)
  return (
    <div><PageHeader title={`Questionnaire · ${label}`} sub={`${i.status}${i.submittedAt ? ' · submitted ' + fmtDate(i.submittedAt) : ''}`} actions={<><button className="btn btn-ghost" onClick={() => setLink(true)}>Client link</button>{p && <Link className="btn btn-dark" to={`/app/projects/${p.id}?tab=Intake`}>Open project {p.code}</Link>}</>} />
      <IntakeForm intakeId={i.id} by={s.settings.userName} staff />
      {link && <CopyLink title="Questionnaire link" url={clientUrl(`/intake/${i.id}`)} onClose={() => setLink(false)} />}
    </div>
  )
}
