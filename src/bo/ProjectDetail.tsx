import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Download, ExternalLink, Plus, Trash2, UserPlus } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { RESEARCH_STAGES, type Deliverable, type DelType, type LogEntry, type Person, type Project } from '../lib/types'
import { Badge, Confirm, Field, Modal, PageHeader, Progress, Switch, Tabs, statusTone, useToast } from '../components/ui'
import { ActivityPanel, CopyLink, LINE_NAME, clientUrl } from './shared'
import { IntakeForm, PersonFields, AddPerson, patchIntake } from '../forms/IntakeForm'
import { Files, FileChip } from '../forms/Files'
import { FamilyTimeline, GenerationList, Pedigree } from '../components/Pedigree'
import { RequestReview } from '../components/Reviews'
import { ReportCard } from './Report'
import { STEPS, stepProgress } from '../forms/schema'
import { clientLabel, hoursPct, hoursUsed, invStatus, invTotal, logActivity } from '../lib/calc'
import { makeDeliverable } from '../lib/export'
import { download, fmtDate, fmtShort, money, today, uid, addDays } from '../lib/util'
import { gedcom, personEvents, personFull, shortSlot, filled, bySlot } from '../lib/genea'
import { pedigreeText, timelineText } from '../lib/export'
import { familyGroupSheet } from '../lib/genea'

const TABS = ['Overview', 'Intake', 'Family tree', 'Research log', 'Deliverables', 'Files', 'Billing', 'Activity'] as const
type Tab = (typeof TABS)[number]
const DEL_TYPES: DelType[] = ['Research report', 'Pedigree chart', 'Family group sheets', 'Timeline', 'Research log', 'Document copies', 'GEDCOM file', 'Family book', 'Other']

export default function ProjectDetail() {
  const { id } = useParams(); const s = useStore(); const nav = useNavigate(); const toast = useToast(); const [sp, setSp] = useSearchParams()
  const p = s.projects.find(x => x.id === id); const [link, setLink] = useState(false); const [del, setDel] = useState(false)
  if (!p) return <div className="card p-8 text-center"><p>Project not found.</p><Link to="/app/projects" className="btn btn-dark mt-3">Back to projects</Link></div>
  const tab = (TABS.includes(sp.get('tab') as Tab) ? sp.get('tab') : 'Overview') as Tab
  const c = s.contacts.find(x => x.id === p.contactId); const cName = clientLabel(s, p.contactId); const mut = (fn: (x: Project) => void) => update(q => fn(q.projects.find(z => z.id === p.id)!))
  return (
    <div>
      <PageHeader title={p.name} sub={`${p.code} · ${LINE_NAME[p.line]} · `} actions={<><Link to={`/app/reports/${p.id}`} className="btn btn-ghost">Open report</Link>{p.status === 'Completed' && <RequestReviewBtn contactId={p.contactId} projectId={p.id} />}<button className="btn btn-ghost" onClick={() => setLink(true)}><ExternalLink size={15} />Client page link</button><button className="btn btn-ghost" onClick={() => setDel(true)}><Trash2 size={15} />Delete</button></>} />
      <div className="-mt-3 mb-3 text-sm text-slate2">Client: {c && !c.archived ? <Link className="font-semibold text-brand-dk underline" to={`/app/clients/${c.id}`}>{c.name}</Link> : <span>{cName}</span>} · due {fmtDate(p.due)}</div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Field label="Project status"><select className="inp" value={p.status} onChange={e => { mut(x => { x.status = e.target.value as Project['status'] }); update(q => logActivity(q, 'project', p.id, `Status set to ${e.target.value}.`)); toast('Status updated') }}>{['Active', 'On hold', 'Completed'].map(x => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Research status"><select className="inp" value={p.stage} onChange={e => { mut(x => { x.stage = e.target.value as Project['stage'] }); update(q => logActivity(q, 'project', p.id, `Research status: ${e.target.value}.`)); toast('Research status updated') }}>{RESEARCH_STAGES.map(x => <option key={x}>{x}</option>)}</select></Field>
        <div><span className="lbl">Hours used</span><div className="mt-2.5"><Progress pct={hoursPct(p)} /><div className="mt-1 text-xs text-slate2">{hoursUsed(p).toFixed(1)} of {p.hoursAuthorized} authorized · fee {money(p.budget)}</div></div></div>
      </div>
      <Tabs tabs={TABS} value={tab} onChange={t => setSp({ tab: t })} />
      {tab === 'Overview' && <Overview p={p} mut={mut} />}
      {tab === 'Intake' && <IntakeTab p={p} />}
      {tab === 'Family tree' && <TreeTab p={p} />}
      {tab === 'Research log' && <LogTab p={p} mut={mut} />}
      {tab === 'Deliverables' && <DelTab p={p} mut={mut} />}
      {tab === 'Files' && <FilesTab p={p} />}
      {tab === 'Billing' && <BillingTab p={p} />}
      {tab === 'Activity' && <div className="card p-4"><ActivityPanel entity="project" entityId={p.id} also={[{ entity: 'contact', id: p.contactId }]} /></div>}
      {link && <CopyLink url={clientUrl(`/portal/${p.id}`)} title="Client project page" onClose={() => setLink(false)} body="The client sees status, deliverables, family tree, files and invoices. It opens directly with no login." />}
      {del && <Confirm title="Delete project?" body="The project, research log and deliverables are removed. The client record and invoices stay." confirmLabel="Delete project" onClose={() => setDel(false)} onConfirm={() => { update(q => { q.projects = q.projects.filter(x => x.id !== p.id); q.intakes.forEach(i => { if (i.projectId === p.id) i.projectId = undefined }) }); toast('Project deleted'); nav('/app/projects') }} />}
    </div>
  )
}
type M = { p: Project; mut: (fn: (x: Project) => void) => void }
function Overview({ p, mut }: M) {
  const [obj, setObj] = useState(''); const [task, setTask] = useState('')
  const ob = [['agreement', 'Agreement / quote signed'], ['retainer', 'Retainer received'], ['intake', 'Intake questionnaire received'], ['plan', 'Research plan approved by client']] as const
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {p.deliverables.some(d => d.type === 'Research report') && <ReportCard projectId={p.id} />}
        <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Scope</h2><textarea rows={3} className="inp" aria-label="Project summary" value={p.summary} onChange={e => mut(x => { x.summary = e.target.value })} /><p className="mt-1 text-xs text-slate2">Saves automatically.</p></div>
        <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Research questions</h2>
          <ul className="space-y-2">{p.objectives.map(o => <li key={o.id} className="flex flex-col gap-2 sm:flex-row sm:items-center"><input aria-label="Research question" className="inp flex-1" value={o.text} onChange={e => mut(x => { x.objectives.find(z => z.id === o.id)!.text = e.target.value })} /><select aria-label="Question status" className="inp sm:w-36" value={o.status} onChange={e => mut(x => { x.objectives.find(z => z.id === o.id)!.status = e.target.value as typeof o.status })}>{['Open', 'In progress', 'Resolved', 'Brick wall'].map(x => <option key={x}>{x}</option>)}</select><button aria-label="Remove question" className="rounded p-2 hover:bg-mist" onClick={() => mut(x => { x.objectives = x.objectives.filter(z => z.id !== o.id) })}><Trash2 size={15} /></button></li>)}</ul>
          <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); if (!obj.trim()) return; mut(x => { x.objectives.push({ id: uid(), text: obj.trim(), status: 'Open' }) }); setObj('') }}><input className="inp" placeholder="Add a research question" value={obj} onChange={e => setObj(e.target.value)} /><button className="btn btn-dark">Add</button></form></div>
        <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Tasks</h2>
          <ul className="space-y-1.5">{p.tasks.map(t => <li key={t.id} className="flex items-center gap-2 text-sm"><input type="checkbox" aria-label={t.title} className="h-4 w-4 accent-[#f07800]" checked={t.done} onChange={e => mut(x => { x.tasks.find(z => z.id === t.id)!.done = e.target.checked })} /><span className={t.done ? 'flex-1 text-slate2 line-through' : 'flex-1'}>{t.title}</span><span className={`text-xs ${!t.done && t.due < today() ? 'text-red-600' : 'text-slate2'}`}>{fmtShort(t.due)}</span><button aria-label="Remove task" className="rounded p-1 hover:bg-mist" onClick={() => mut(x => { x.tasks = x.tasks.filter(z => z.id !== t.id) })}><Trash2 size={13} /></button></li>)}</ul>
          <form className="mt-3 flex gap-2" onSubmit={e => { e.preventDefault(); if (!task.trim()) return; mut(x => { x.tasks.push({ id: uid(), title: task.trim(), due: addDays(today(), 7), done: false }) }); setTask('') }}><input className="inp" placeholder="Add a task" value={task} onChange={e => setTask(e.target.value)} /><button className="btn btn-dark">Add</button></form></div>
      </div>
      <div className="space-y-4"><div className="card p-4"><h2 className="mb-1 font-serif text-lg font-semibold">Onboarding checklist</h2>{ob.map(([k, l]) => <div key={k} className="flex items-center justify-between gap-3 border-t border-line py-2 text-sm first:border-0"><span>{l}</span><Switch label={l} checked={p.onboarding[k]} onChange={v => mut(x => { x.onboarding[k] = v })} /></div>)}</div>
        <div className="card space-y-3 p-4 text-sm"><h2 className="font-serif text-lg font-semibold">Details</h2><Field label="Fee ($)"><input type="number" className="inp" value={p.budget} onChange={e => mut(x => { x.budget = +e.target.value })} /></Field><Field label="Hours authorized"><input type="number" className="inp" value={p.hoursAuthorized} onChange={e => mut(x => { x.hoursAuthorized = Math.max(1, +e.target.value) })} /></Field><Field label="Due date"><input type="date" className="inp" value={p.due} onChange={e => mut(x => { x.due = e.target.value })} /></Field></div></div>
    </div>
  )
}
function IntakeTab({ p }: { p: Project }) {
  const s = useStore(); const i = s.intakes.find(x => x.id === p.intakeId); const [edit, setEdit] = useState(false)
  if (!i) return <div className="card p-6 text-center text-sm text-slate2">No questionnaire is attached to this project yet.</div>
  const by = s.settings.userName
  if (edit) return <div><button className="btn btn-ghost btn-sm mb-3" onClick={() => setEdit(false)}>← Back to answers</button><IntakeForm intakeId={i.id} by={by} staff /></div>
  const show = (v: any) => Array.isArray(v) ? (typeof v[0] === 'string' ? v.join(', ') : v.map(o => Object.entries(o).filter(([k, x]) => k !== '_id' && x).map(([, x]) => String(x)).join(' · ')).join('  |  ')) : String(v)
  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4"><div><div className="font-semibold">Family history questionnaire <Badge tone={statusTone(i.status)}>{i.status}</Badge></div><div className="text-sm text-slate2">{stepProgress(i.answers, i.persons)}% answered · {i.persons.filter(filled).length} people · {s.files.filter(f => f.intakeId === i.id).length} files · {i.submittedAt ? `submitted ${fmtDate(i.submittedAt)}` : `updated ${fmtDate(i.updatedAt)}`}</div></div>
        <div className="flex gap-2"><Link to={`/intake/${i.id}`} className="btn btn-ghost btn-sm">Client view</Link><button className="btn btn-dark btn-sm" onClick={() => setEdit(true)}>Edit or enter answers</button></div></div>
      {STEPS.filter(st => st.fields).map(st => { const rows = st.fields!.filter(f => f.type !== 'files' && (Array.isArray(i.answers[f.k]) ? i.answers[f.k].length : i.answers[f.k])); return (
        <div key={st.id} className="card p-4"><h3 className="font-serif text-lg font-semibold">{st.title}</h3>{rows.length ? <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">{rows.map(f => <div key={f.k} className={Array.isArray(i.answers[f.k]) || String(i.answers[f.k]).length > 70 ? 'sm:col-span-2' : ''}><dt className="text-xs font-semibold text-slate2">{f.label}</dt><dd>{show(i.answers[f.k])}</dd></div>)}</dl> : <p className="mt-1 text-sm text-slate2">Nothing entered in this section.</p>}</div>) })}
      <div className="card p-4 text-sm text-slate2">People entered are on the Family tree tab; uploaded documents and photos are on the Files tab.</div>
    </div>
  )
}
function PersonModal({ iid, pid, onClose }: { iid: string; pid: string; onClose: () => void }) {
  const s = useStore(); const i = s.intakes.find(x => x.id === iid)!; const p = i.persons.find(x => x.id === pid)
  if (!p) return null
  const ev = personEvents(p)
  return (
    <Modal wide title={personFull(p) || 'Person'} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}>
      <PersonFields p={p} intakeId={iid} by={s.settings.userName} set={(k, v) => patchIntake(iid, x => { const q = x.persons.find(z => z.id === pid); if (q) (q as any)[k] = v })} />
      <h3 className="mb-1 mt-5 font-serif text-lg font-semibold">Timeline</h3>{ev.length ? <ul className="space-y-1 text-sm">{ev.map((e, n) => <li key={n}><b>{e.when || e.year || '—'}</b> · {e.text}</li>)}</ul> : <p className="text-sm text-slate2">Add dates and places above to build a timeline.</p>}
    </Modal>
  )
}
function TreeTab({ p }: { p: Project }) {
  const s = useStore(); const i = s.intakes.find(x => x.id === p.intakeId); const [sel, setSel] = useState<string | null>(null); const [add, setAdd] = useState<number | boolean>(false); const [treeView, setTreeView] = useState<'Chart' | 'By generation'>('Chart'); const toast = useToast()
  if (!i) return <div className="card p-6 text-center text-sm text-slate2">No intake yet, so there is no tree.</div>
  const others = i.persons.filter(x => !x.slot && personFull(x))
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-serif text-lg font-semibold">Family tree</h2><p className="text-sm text-slate2">Built from the intake answers. Tap a person to view or edit; edits update the intake.</p></div>
        <div className="flex flex-wrap gap-2"><button className="btn btn-primary btn-sm" onClick={() => setAdd(true)}><UserPlus size={14} />Add another person</button><button className="btn btn-ghost btn-sm" onClick={() => { download(`${p.code}-tree.ged`, gedcom(i, p.name)); toast('GEDCOM downloaded') }}><Download size={14} />GEDCOM</button><button className="btn btn-ghost btn-sm" onClick={() => download(`${p.code}-pedigree.txt`, pedigreeText(i))}><Download size={14} />Pedigree</button><button className="btn btn-ghost btn-sm" onClick={() => download(`${p.code}-family-group-sheets.txt`, [2, 4, 6].map(n => familyGroupSheet(i, n)).join('\n\n----------------\n\n'))}><Download size={14} />Family group sheets</button><button className="btn btn-ghost btn-sm" onClick={() => download(`${p.code}-timeline.txt`, timelineText(i))}><Download size={14} />Timeline</button></div></div>
      <div className="flex flex-wrap gap-2">
        {(['Chart', 'By generation'] as const).map(v => <button key={v} className={`btn btn-sm ${treeView === v ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTreeView(v)}>{v}</button>)}
      </div>
      {treeView === 'Chart' ? <Pedigree intake={i} onSelect={x => setSel(x.id)} onAdd={n => setAdd(n)} /> : <div className="card p-4"><GenerationList intake={i} onSelect={x => setSel(x.id)} onAdd={n => setAdd(n)} /></div>}
      <FamilyTimeline intake={i} onSelect={x => { const person = i.persons.find(z => z.id === x.id); if (person) setSel(person.id) }} />
      {others.length > 0 && <div className="card p-4"><h3 className="mb-2 font-semibold">Spouses, children, siblings and other relatives</h3><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{others.map(x => <button key={x.id} onClick={() => setSel(x.id)} className="rounded-lg border border-line p-3 text-left text-sm hover:border-brand"><div className="text-xs font-semibold uppercase text-slate2">{x.relation || x.role}</div><div className="font-medium">{personFull(x)}</div><div className="text-xs text-slate2">{x.birthDate ? `b. ${x.birthDate}` : ''} {x.birthPlace}</div></button>)}</div></div>}
      {sel && <PersonModal iid={i.id} pid={sel} onClose={() => setSel(null)} />}
      {add && <Modal wide title="Add a person" onClose={() => setAdd(false)}><AddPerson intake={i} by={s.settings.userName} defaultSlot={typeof add === 'number' ? add : undefined} onDone={() => setAdd(false)} /></Modal>}
    </div>
  )
}
const blankLog = (): LogEntry => ({ id: uid(), date: today(), person: '', repository: '', search: '', citation: '', result: 'Positive', hours: 1, next: '' })
function LogTab({ p, mut }: M) {
  const toast = useToast(); const [e, setE] = useState<LogEntry | null>(null); const [isNew, setIsNew] = useState(false)
  const save = () => { mut(x => { if (isNew) x.log.unshift(e!); else x.log = x.log.map(z => z.id === e!.id ? e! : z) }); update(q => logActivity(q, 'project', p.id, `${isNew ? 'Logged' : 'Updated'} research: ${e!.person || 'search'} at ${e!.repository || 'repository'} (${e!.result}, ${e!.hours} h).`)); toast('Research log saved'); setE(null) }
  const csv = () => download(`${p.code}-research-log.csv`, ['Date,Person,Repository,Search,Citation,Result,Hours,Next step', ...p.log.map(l => [l.date, l.person, l.repository, l.search, l.citation, l.result, l.hours, l.next].map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n'), 'text/csv')
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate2">Record every search, including the ones that found nothing, with a citation. {hoursUsed(p).toFixed(1)} hours logged.</p><div className="flex gap-2"><button className="btn btn-ghost btn-sm" onClick={csv}><Download size={14} />Export CSV</button><button className="btn btn-primary btn-sm" onClick={() => { setIsNew(true); setE(blankLog()) }}><Plus size={14} />Log research</button></div></div>
      <div className="space-y-2">{p.log.map(l => <button key={l.id} onClick={() => { setIsNew(false); setE({ ...l }) }} className="card block w-full p-3 text-left hover:border-brand"><div className="flex flex-wrap items-center justify-between gap-2"><div className="text-sm font-semibold">{l.person} · {l.repository}</div><div className="flex items-center gap-2"><Badge tone={statusTone(l.result)}>{l.result}</Badge><span className="text-xs text-slate2">{l.hours} h · {fmtShort(l.date)}</span></div></div><div className="mt-1 text-sm">{l.search}</div><div className="mt-1 text-xs italic text-slate2">{l.citation}</div>{l.next && <div className="mt-1 text-xs text-slate2">Next: {l.next}</div>}</button>)}{p.log.length === 0 && <div className="card p-6 text-center text-sm text-slate2">No research logged yet.</div>}</div>
      {e && <Modal wide title={isNew ? 'Log research' : 'Research entry'} onClose={() => setE(null)} footer={<>{!isNew && <button className="btn btn-ghost mr-auto" onClick={() => { mut(x => { x.log = x.log.filter(z => z.id !== e.id) }); setE(null); toast('Entry removed') }}>Delete</button>}<button className="btn btn-ghost" onClick={() => setE(null)}>Cancel</button><button className="btn btn-primary" onClick={save}>Save entry</button></>}>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Date"><input type="date" className="inp" value={e.date} onChange={x => setE({ ...e, date: x.target.value })} /></Field><Field label="Hours"><input type="number" step="0.25" min={0} className="inp" value={e.hours} onChange={x => setE({ ...e, hours: +x.target.value })} /></Field>
          <Field label="Person or family searched"><input className="inp" value={e.person} onChange={x => setE({ ...e, person: x.target.value })} /></Field><Field label="Repository or source"><input className="inp" value={e.repository} onChange={x => setE({ ...e, repository: x.target.value })} placeholder="e.g. FamilySearch, county recorder" /></Field>
          <Field label="Research question" className="sm:col-span-2"><select className="inp" value={e.objectiveId || ''} onChange={x => setE({ ...e, objectiveId: x.target.value || undefined })}><option value="">General</option>{p.objectives.map(o => <option key={o.id} value={o.id}>{o.text.slice(0, 70)}</option>)}</select></Field>
          <Field label="What was searched" className="sm:col-span-2"><textarea rows={2} className="inp" value={e.search} onChange={x => setE({ ...e, search: x.target.value })} /></Field>
          <Field label="Source citation" className="sm:col-span-2"><textarea rows={2} className="inp" value={e.citation} onChange={x => setE({ ...e, citation: x.target.value })} /></Field>
          <Field label="Result"><select className="inp" value={e.result} onChange={x => setE({ ...e, result: x.target.value as LogEntry['result'] })}>{['Positive', 'Negative', 'Inconclusive'].map(r => <option key={r}>{r}</option>)}</select></Field><Field label="Next step"><input className="inp" value={e.next} onChange={x => setE({ ...e, next: x.target.value })} /></Field></div></Modal>}
    </div>
  )
}
function DelTab({ p, mut }: M) {
  const s = useStore(); const toast = useToast(); const [add, setAdd] = useState(false); const [f, setF] = useState({ title: '', type: 'Research report' as DelType, due: addDays(today(), 30) })
  return (
    <div>
      <div className="mb-3 flex items-center justify-between"><p className="text-sm text-slate2">Reports, charts and records you will hand to the client. Delivered items appear on their project page.</p><button className="btn btn-primary btn-sm" onClick={() => setAdd(true)}><Plus size={14} />Add deliverable</button></div>
      <div className="card divide-y divide-line">{p.deliverables.map(d => <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><div><div className="font-semibold">{d.title}</div><div className="text-xs text-slate2">{d.type} · due {fmtDate(d.due)}{d.delivered ? ` · delivered ${fmtDate(d.delivered)}` : ''}</div></div>
        <div className="flex flex-wrap items-center gap-2">{d.type === 'Research report' && <Link to={`/app/reports/${p.id}`} className="btn btn-ghost btn-sm">Open preview</Link>}<select aria-label="Deliverable status" className="inp w-40" value={d.status} onChange={e => { const v = e.target.value as Deliverable['status']; mut(x => { const z = x.deliverables.find(y => y.id === d.id)!; z.status = v; z.delivered = v === 'Delivered' ? today() : undefined }); if (v === 'Delivered') { update(q => logActivity(q, 'project', p.id, `Delivered: ${d.title}.`)); toast('Marked delivered; visible on the client page') } }}>{['Not started', 'In progress', 'Ready for review', 'Delivered'].map(x => <option key={x}>{x}</option>)}</select>
          <button className="btn btn-ghost btn-sm" onClick={() => makeDeliverable(s, p, d)}><Download size={13} />Generate</button><button aria-label="Remove deliverable" className="rounded p-2 hover:bg-mist" onClick={() => mut(x => { x.deliverables = x.deliverables.filter(z => z.id !== d.id) })}><Trash2 size={15} /></button></div></div>)}{p.deliverables.length === 0 && <p className="p-6 text-center text-sm text-slate2">No deliverables yet.</p>}</div>
      {add && <Modal title="Add deliverable" onClose={() => setAdd(false)} footer={<><button className="btn btn-ghost" onClick={() => setAdd(false)}>Cancel</button><button className="btn btn-primary" onClick={() => { mut(x => { x.deliverables.push({ id: uid(), title: f.title || f.type, type: f.type, status: 'Not started', due: f.due }) }); setAdd(false); toast('Deliverable added') }}>Add</button></>}>
        <div className="space-y-3"><Field label="Title"><input className="inp" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} placeholder="e.g. Family group sheets, Hargrove couple" /></Field><Field label="Type"><select className="inp" value={f.type} onChange={e => setF({ ...f, type: e.target.value as DelType })}>{DEL_TYPES.map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Due"><input type="date" className="inp" value={f.due} onChange={e => setF({ ...f, due: e.target.value })} /></Field></div></Modal>}
    </div>
  )
}
function FilesTab({ p }: { p: Project }) {
  const s = useStore(); const i = s.intakes.find(x => x.id === p.intakeId)
  if (!i) return <div className="card p-6 text-center text-sm text-slate2">No intake yet, so no files.</div>
  const files = s.files.filter(f => f.intakeId === i.id)
  const who = (pid?: string) => { const x = i.persons.find(z => z.id === pid); return x ? personFull(x) || x.relation : 'General' }
  return (
    <div className="space-y-4"><div className="card p-4"><h2 className="mb-1 font-serif text-lg font-semibold">Documents and photos ({files.length})</h2><p className="mb-3 text-sm text-slate2">Everything the client uploaded on the questionnaire, plus files you add here. Each person’s files are also on their record.</p>
      <div className="space-y-1.5">{files.map(f => <div key={f.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_180px]"><FileChip f={f} onRemove={() => update(q => { q.files = q.files.filter(z => z.id !== f.id) })} /><div className="text-xs text-slate2">For: {who(f.personId)}</div></div>)}{files.length === 0 && <p className="text-sm text-slate2">No files yet.</p>}</div></div>
      <div className="card p-4"><h3 className="mb-2 font-semibold">Add a file to this project</h3><Files intakeId={i.id} field="rec.files" by={s.settings.userName} /></div></div>
  )
}
function BillingTab({ p }: { p: Project }) {
  const s = useStore(); const invs = s.invoices.filter(i => i.projectId === p.id); const qs = s.quotes.filter(q => q.id === p.quoteId)
  return (
    <div className="grid gap-4 lg:grid-cols-2"><div className="card p-4"><div className="mb-2 flex items-center justify-between"><h2 className="font-serif text-lg font-semibold">Invoices</h2><Link to={`/app/invoices?new=1&project=${p.id}`} className="btn btn-primary btn-sm"><Plus size={14} />New invoice</Link></div>{invs.map(i => <Link key={i.id} to={`/app/invoices/${i.id}`} className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm first:border-0"><span>{i.number} · {i.label.slice(0, 40)}</span><span className="flex items-center gap-2">{money(invTotal(i))}<Badge tone={statusTone(invStatus(i))}>{invStatus(i)}</Badge></span></Link>)}{invs.length === 0 && <p className="text-sm text-slate2">No invoices yet.</p>}</div>
      <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Quote</h2>{qs.map(q => <Link key={q.id} to={`/app/quotes/${q.id}`} className="flex items-center justify-between gap-2 text-sm"><span>{q.number} · {q.title}</span><Badge tone={statusTone(q.status)}>{q.status}</Badge></Link>)}{qs.length === 0 && <p className="text-sm text-slate2">This project did not come from a quote.</p>}</div></div>
  )
}

function RequestReviewBtn({ contactId, projectId }: { contactId: string; projectId?: string }) {
  const [open, setOpen] = useState(false)
  return <><button className="btn btn-ghost" onClick={() => setOpen(true)}>Request a review</button>{open && <RequestReview contactId={contactId} projectId={projectId} onClose={() => setOpen(false)} />}</>
}
