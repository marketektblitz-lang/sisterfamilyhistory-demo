import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { RESEARCH_STAGES, type LineSlug, type Project } from '../lib/types'
import { Badge, Field, Modal, PageHeader, Progress, Table, statusTone, useToast } from '../components/ui'
import { LINE_NAME } from './shared'
import { clientLabel, hoursPct, hoursUsed, logActivity, nextProjectCode } from '../lib/calc'
import { ensureIntake } from '../lib/actions'
import { addDays, fmtShort, money, today, uid } from '../lib/util'
import { LINES } from '../lib/content'

export default function Projects() {
  const s = useStore(); const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const [f, setF] = useState('All')
  const list = s.projects.filter(p => f === 'All' || p.status === f)
  return (
    <div>
      <PageHeader title="Projects" sub="One project per client engagement, with research status, family tree, research log and deliverables." actions={<button className="btn btn-primary" onClick={() => setSp({ new: '1' })}><Plus size={16} />New project</button>} />
      <div className="mb-3 flex flex-wrap gap-2">{['All', 'Active', 'On hold', 'Completed'].map(x => <button key={x} onClick={() => setF(x)} className={`rounded-full border px-3 py-1 text-sm ${f === x ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>{x}</button>)}</div>
      <Table><thead className="border-b border-line"><tr><th className="th">Project</th><th className="th">Research status</th><th className="th">Hours</th><th className="th">Due</th><th className="th">Status</th></tr></thead>
        <tbody className="divide-y divide-line">{list.map(p => <tr key={p.id} className="cursor-pointer hover:bg-mist/60" onClick={() => nav(`/app/projects/${p.id}`)}><td className="td"><Link to={`/app/projects/${p.id}`} className="font-semibold text-brand-dk" onClick={e => e.stopPropagation()}>{p.name}</Link><div className="text-xs text-slate2">{p.code} · {clientLabel(s, p.contactId)} · {LINE_NAME[p.line]}</div></td><td className="td"><Badge tone="brand">{p.stage}</Badge></td><td className="td w-40"><Progress pct={hoursPct(p)} /><div className="mt-0.5 text-xs text-slate2">{hoursUsed(p).toFixed(1)} of {p.hoursAuthorized}</div></td><td className="td">{fmtShort(p.due)}</td><td className="td"><Badge tone={statusTone(p.status)}>{p.status}</Badge></td></tr>)}</tbody></Table>
      {sp.get('new') && <NewProject onClose={() => setSp({})} />}
    </div>
  )
}
function NewProject({ onClose }: { onClose: () => void }) {
  const s = useStore(); const nav = useNavigate(); const toast = useToast()
  const [f, setF] = useState({ contactId: s.contacts.find(c => !c.archived)?.id || '', name: '', line: 'research' as LineSlug, budget: 1350, hours: 20, summary: '' })
  const create = () => { const id = 'p' + uid(); let ok = false; update(q => { const c = q.contacts.find(x => x.id === f.contactId); if (!c) return; ok = true; const i = ensureIntake(q, c.id, id); const p: Project = { id, code: nextProjectCode(q, c.name), name: f.name || `${c.name} family history`, contactId: c.id, intakeId: i.id, line: f.line, status: 'Active', stage: 'Intake & agreement', budget: f.budget, hoursAuthorized: f.hours, start: today(), due: addDays(today(), 60), summary: f.summary, onboarding: { agreement: false, retainer: false, intake: i.status === 'Submitted', plan: false }, objectives: [{ id: uid(), text: f.summary || 'Define the research question with the client', status: 'Open' }], log: [], deliverables: [{ id: uid(), title: 'Research report with citations', type: 'Research report', status: 'Not started', due: addDays(today(), 50) }], tasks: [{ id: uid(), title: 'Send agreement and retainer invoice', due: addDays(today(), 2), done: false }], portal: true }; q.projects.unshift(p); i.projectId = id; logActivity(q, 'project', id, 'Project created.') }); if (!ok) return; toast('Project created'); onClose(); nav(`/app/projects/${id}`) }
  return (
    <Modal title="New project" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={create}>Create project</button></>}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Client" className="sm:col-span-2"><select className="inp" value={f.contactId} onChange={e => setF({ ...f, contactId: e.target.value })}>{s.contacts.filter(c => !c.archived).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Project name" className="sm:col-span-2"><input className="inp" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="e.g. Smith paternal line" /></Field>
        <Field label="Service"><select className="inp" value={f.line} onChange={e => setF({ ...f, line: e.target.value as LineSlug })}>{LINES.map(l => <option key={l.slug} value={l.slug}>{l.name}</option>)}</select></Field>
        <Field label="Fee ($)"><input type="number" className="inp" value={f.budget} onChange={e => setF({ ...f, budget: +e.target.value })} /></Field><Field label="Hours authorized"><input type="number" className="inp" value={f.hours} onChange={e => setF({ ...f, hours: +e.target.value })} /></Field>
        <Field label="Research question" className="sm:col-span-2"><textarea rows={2} className="inp" value={f.summary} onChange={e => setF({ ...f, summary: e.target.value })} /></Field></div>
      <p className="mt-2 text-xs text-slate2">Budget {money(f.budget)}. A questionnaire is attached to the project automatically.</p>
    </Modal>
  )
}
export { RESEARCH_STAGES }
