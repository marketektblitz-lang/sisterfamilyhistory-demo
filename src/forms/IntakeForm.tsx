import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Plus, Trash2, UserPlus, CheckCircle2, Paperclip } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { emptyPerson, type Intake, type Person } from '../lib/types'
import { PERSON_FIELDS, STEPS, stepProgress, type F } from './schema'
import { Files } from './Files'
import { Badge, Field, Progress, useToast } from '../components/ui'
import { Pedigree } from '../components/Pedigree'
import { personFull, shortSlot, slotLabel, lifeSpan, filled } from '../lib/genea'
import { cx, fmtDateTime, uid } from '../lib/util'
import { submitIntake, syncIntakeClient, purgeOrphanFiles } from '../lib/actions'
import { intakeFiles } from '../lib/calc'

const touch = (x: Intake) => { x.updatedAt = new Date().toISOString(); if (x.status === 'Not started') x.status = 'In progress' }
export const patchIntake = (id: string, fn: (x: Intake) => void) => update(q => { const x = q.intakes.find(z => z.id === id); if (x) { fn(x); touch(x); syncIntakeClient(q, x); purgeOrphanFiles(q, id) } })
const PATERNAL = [2, 4, 5, 8, 9, 10, 11], MATERNAL = [3, 6, 7, 12, 13, 14, 15]

function Ctl({ f, v, on }: { f: { type?: string; opts?: string[]; ph?: string; label: string; k?: string }; v: any; on: (v: any) => void }) {
  const t = f.type || 'text'
  if (t === 'long') return <textarea rows={3} className="inp" placeholder={f.ph} value={v || ''} onChange={e => on(e.target.value)} />
  if (t === 'select') return <select className="inp" value={v || ''} onChange={e => on(e.target.value)} aria-label={f.label}>{f.opts!.map(o => <option key={o} value={o}>{o || 'Select (optional)'}</option>)}</select>
  if (t === 'yesno') return <div className="flex gap-2">{['Yes', 'No', 'Not sure'].map(o => <button type="button" key={o} aria-pressed={v === o} onClick={() => on(v === o ? '' : o)} className={cx('rounded-lg border px-4 py-2 text-sm font-medium', v === o ? 'border-brand bg-brand-lt' : 'border-line bg-white hover:bg-mist')}>{o}</button>)}</div>
  return <input className="inp" type={t === 'email' || t === 'tel' || t === 'url' ? t : 'text'} placeholder={f.ph} value={v || ''} onChange={e => on(e.target.value)} />
}
function Checks({ opts, v, on }: { opts: string[]; v: string[]; on: (v: string[]) => void }) {
  const cur = v || []
  return <div className="grid gap-1.5 sm:grid-cols-2">{opts.map(o => <label key={o} className="flex cursor-pointer items-start gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm hover:bg-mist"><input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#f07800]" checked={cur.includes(o)} onChange={e => on(e.target.checked ? [...cur, o] : cur.filter(x => x !== o))} />{o}</label>)}</div>
}

function FieldBlock({ f, intake, by, setAns }: { f: F; intake: Intake; by: string; setAns: (k: string, v: any) => void }) {
  const v = intake.answers[f.k]
  if (f.type === 'files') return <div className="sm:col-span-2"><span className="lbl">{f.label}</span>{f.help && <p className="mb-1.5 text-xs text-slate2">{f.help}</p>}<Files intakeId={intake.id} field={f.k} by={by} /></div>
  if (f.type === 'checks' || f.type === 'consent') return <div className="sm:col-span-2"><span className="lbl">{f.label}</span><Checks opts={f.opts!} v={v} on={x => setAns(f.k, x)} /></div>
  if (f.type === 'list') {
    const items: any[] = v || []
    const setItem = (i: number, k: string, val: any) => setAns(f.k, items.map((it, j) => j === i ? { ...it, [k]: val } : it))
    return (
      <div className="sm:col-span-2"><span className="lbl">{f.label}</span>
        <div className="space-y-3">{items.map((it, i) => (
          <div key={it._id} className="rounded-xl border border-line bg-mist p-3"><div className="grid gap-3 sm:grid-cols-2">
            {f.sub!.map(sf => <Field key={sf.k} label={sf.label} className={sf.half ? '' : 'sm:col-span-2'}><Ctl f={sf} v={it[sf.k]} on={val => setItem(i, sf.k, val)} /></Field>)}
          </div><button type="button" className="btn btn-ghost btn-sm mt-3" onClick={() => setAns(f.k, items.filter((_, j) => j !== i))}><Trash2 size={13} />Remove</button></div>
        ))}</div>
        <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => setAns(f.k, [...items, { _id: uid() }])}><Plus size={14} />{f.addLabel || 'Add another'}</button>
      </div>
    )
  }
  return <Field label={f.label} className={f.half ? '' : 'sm:col-span-2'}><Ctl f={f} v={v} on={x => setAns(f.k, x)} />{f.help && <span className="mt-1 block text-xs text-slate2">{f.help}</span>}</Field>
}

export function PersonFields({ p, set, intakeId, by }: { p: Person; set: (k: string, v: string) => void; intakeId: string; by: string }) {
  return (
    <div>
      <p className="mb-3 rounded-lg bg-brand-lt px-3 py-2 text-xs text-ink">Fill in what you know. Every field is optional. Approximate dates such as <b>abt 1890</b>, <b>before 1920</b> or <b>spring 1944</b> are welcome.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {PERSON_FIELDS.map(f => <Field key={f.k} label={f.label} className={f.half ? '' : 'sm:col-span-2'}>
          {f.opts ? <select className="inp" value={(p as any)[f.k] || ''} onChange={e => set(f.k, e.target.value)}>{f.opts.map(o => <option key={o} value={o}>{o || 'Select (optional)'}</option>)}</select>
            : f.long ? <textarea rows={2} className="inp" placeholder={f.ph} value={(p as any)[f.k] || ''} onChange={e => set(f.k, e.target.value)} />
            : <input className="inp" placeholder={f.ph} value={(p as any)[f.k] || ''} onChange={e => set(f.k, e.target.value)} />}
        </Field>)}
      </div>
      <div className="mt-4"><div className="lbl flex items-center gap-1"><Paperclip size={12} />Photos and documents for this person</div><Files intakeId={intakeId} personId={p.id} by={by} compact /></div>
    </div>
  )
}

function PersonCard({ p, label, intake, by, open: o0, onRemove }: { p: Person; label: string; intake: Intake; by: string; open?: boolean; onRemove?: () => void }) {
  const [open, setOpen] = useState(!!o0); const s = useStore()
  const nFiles = s.files.filter(f => f.intakeId === intake.id && f.personId === p.id).length
  const set = (k: string, v: string) => patchIntake(intake.id, x => { const q = x.persons.find(z => z.id === p.id); if (q) (q as any)[k] = v })
  return (
    <div className="rounded-xl border border-line bg-white">
      <button type="button" aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen(!open)}>
        <div className="min-w-0 flex-1"><div className="text-xs font-semibold uppercase tracking-wide text-slate2">{label}</div>
          <div className="truncate font-medium">{personFull(p) || <span className="font-normal text-slate2">Tap to add what you know</span>} <span className="font-normal text-slate2">{lifeSpan(p)}</span></div></div>
        {nFiles > 0 && <Badge tone="brand"><Paperclip size={11} className="mr-1" />{nFiles}</Badge>}
        {filled(p) && <Check size={16} className="text-emerald-600" />}
        <ChevronDown size={18} className={cx('transition', open && 'rotate-180')} />
      </button>
      {open && <div className="border-t border-line p-4"><PersonFields p={p} set={set} intakeId={intake.id} by={by} />{onRemove && <button type="button" className="btn btn-ghost btn-sm mt-4" onClick={onRemove}><Trash2 size={13} />Remove this person</button>}</div>}
    </div>
  )
}

export function AddPerson({ intake, by, onDone, defaultSlot }: { intake: Intake; by: string; onDone: () => void; defaultSlot?: number }) {
  const toast = useToast(); const s = useStore()
  const [p, setP] = useState<Person>(() => intake.draftAdd?.person || emptyPerson({ slot: defaultSlot }))
  const [rel, setRel] = useState<string>(() => intake.draftAdd?.rel || (defaultSlot ? String(defaultSlot) : 'other:Other relative'))
  const [added, setAdded] = useState<string | null>(null)
  const opts = useMemo(() => [...Array.from({ length: 30 }, (_, i) => i + 2).map(n => [String(n), slotLabel(n)]), ['spouse:Spouse', 'Spouse'], ['child:Child', 'Child'], ['sibling:Sibling', 'Brother or sister'], ['other:Aunt or uncle', 'Aunt or uncle'], ['other:Cousin', 'Cousin'], ['other:Other relative', 'Other relative'], ['other:Friend or associate', 'Friend or neighbor']], [])
  const persist = (person: Person, r: string) => patchIntake(intake.id, x => { x.draftAdd = { person, rel: r } })
  useEffect(() => { if (!intake.draftAdd) persist(p, rel) }, [])
  const setField = (k: string, v: string) => setP(o => { const next = { ...o, [k]: v }; persist(next, rel); return next })
  const setRelAndDraft = (r: string) => { setRel(r); persist(p, r) }
  const cancel = () => { update(q => { const x = q.intakes.find(z => z.id === intake.id); if (x) x.draftAdd = undefined; q.files = q.files.filter(f => f.personId !== p.id) }); onDone() }
  const save = () => {
    const slot = /^\d+$/.test(rel) ? +rel : undefined; const [role, relation] = slot ? ['ancestor', shortSlot(slot)] : rel.split(':')
    const taken = slot ? intake.persons.find(x => x.slot === slot && filled(x)) : undefined
    const np: Person = { ...p, slot: taken ? undefined : slot, role: (taken ? 'other' : role) as Person['role'], relation: taken ? `Alternate ${shortSlot(slot!).toLowerCase()}` : relation }
    patchIntake(intake.id, x => { if (slot && !taken) x.persons = x.persons.filter(z => !(z.slot === slot && !filled(z))); x.persons.push(np); x.draftAdd = undefined })
    update(q => { q.files.filter(f => f.personId === p.id).forEach(f => { f.contactId = intake.contactId }) })
    setAdded(personFull(np) || 'this person'); toast('Person added')
  }
  if (added) return (
    <div className="card p-6 text-center"><CheckCircle2 className="mx-auto text-emerald-600" size={44} /><h3 className="mt-3 font-serif text-xl font-semibold">Added {added}</h3>
      <p className="mt-1 text-sm text-slate2">They now appear in the family tree and on your project record.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2"><button className="btn btn-primary" onClick={() => { const np = emptyPerson(); setP(np); setRel('other:Other relative'); persist(np, 'other:Other relative'); setAdded(null) }}><UserPlus size={15} />Add another person</button><button className="btn btn-ghost" onClick={onDone}>Back to the questionnaire</button></div></div>
  )
  void s
  return (
    <div className="card p-4 sm:p-5">
      <h3 className="font-serif text-xl font-semibold">Add another person</h3>
      <p className="mb-4 mt-1 text-sm text-slate2">Add an ancestor, relative or associate. Every field is optional.</p>
      <Field label="How are they related to the person being researched?" className="mb-4"><select className="inp" value={rel} onChange={e => setRelAndDraft(e.target.value)}>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
      <PersonFields p={p} set={setField} intakeId={intake.id} by={by} />
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" className="btn btn-primary" onClick={save}>Add this person</button><button type="button" className="btn btn-ghost" onClick={cancel}>Cancel</button></div>
    </div>
  )
}

export function IntakeForm({ intakeId, by = 'Client', staff }: { intakeId: string; by?: string; staff?: boolean }) {
  const s = useStore(); const toast = useToast(); const intake = s.intakes.find(i => i.id === intakeId)
  const [sp, setSp] = useSearchParams()
  const [adding, setAdding] = useState<number | boolean>(() => !!intake?.draftAdd); const [done, setDone] = useState(false)
  const raw = sp.get('step'); const parsed = raw != null && raw !== '' && Number.isFinite(+raw) ? +raw : NaN
  const step = Math.min(Number.isFinite(parsed) ? Math.max(0, parsed) : (intake?.step ?? 0), STEPS.length - 1)
  useEffect(() => { if (intake?.draftAdd) setAdding(true) }, [intake?.id, !!intake?.draftAdd])
  useEffect(() => {
    if (!intake) return
    if (raw == null) { setSp({ step: String(intake.step || 0) }, { replace: true }); return }
    if (intake.step !== step) update(q => { const x = q.intakes.find(z => z.id === intakeId); if (x) x.step = step })
  }, [step, raw, intakeId])
  const go = (n: number) => { const t = Math.min(Math.max(0, n), STEPS.length - 1); update(q => { const x = q.intakes.find(z => z.id === intakeId); if (x) x.step = t }); setSp({ step: String(t) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  // make sure position cards exist for the visible step
  useEffect(() => {
    if (!intake) return
    const need = [step === 1 ? [1] : step === 2 ? PATERNAL : step === 3 ? MATERNAL : []].flat().filter(n => !intake.persons.some(p => p.slot === n))
    if (need.length) update(q => { const x = q.intakes.find(z => z.id === intakeId)!; need.forEach(n => x.persons.push(emptyPerson({ slot: n, role: n === 1 ? 'subject' : 'ancestor', relation: shortSlot(n) }))) })
  }, [step, intake?.persons.length, intakeId])
  if (!intake) return null
  const setAns = (k: string, v: any) => patchIntake(intakeId, x => { x.answers[k] = v })
  const S = STEPS[step]; const pct = stepProgress(intake.answers, intake.persons)
  const slotsFor = (a: number[]) => a.map(n => intake.persons.find(p => p.slot === n)).filter(Boolean) as Person[]
  const submit = () => { update(q => submitIntake(q, intakeId, by)); setDone(true); window.scrollTo({ top: 0 }) }
  const nFiles = intakeFiles(s, intakeId).length
  const savedAt = fmtDateTime(intake.updatedAt)

  if (done) return (
    <div className="card mx-auto max-w-xl p-8 text-center"><CheckCircle2 className="mx-auto text-emerald-600" size={52} />
      <h2 className="mt-3 font-serif text-2xl font-semibold">{staff ? 'Intake recorded' : 'Thank you. Alice has your family history information'}</h2>
      <p className="mt-2 text-sm text-slate2">{staff ? 'The answers, family tree and files are on the client and project record.' : 'Everything you shared, including your documents and photos, is saved. Alice will review it and be in touch about next steps. You can come back to this link any time to add more.'}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2"><button className="btn btn-primary" onClick={() => { setDone(false); go(0) }}>Add or change something</button>{!staff && <Link to="/" className="btn btn-ghost">Back to the website</Link>}</div>
    </div>
  )
  if (adding) return <AddPerson intake={intake} by={by} defaultSlot={typeof adding === 'number' ? adding : undefined} onDone={() => setAdding(false)} />

  const family = (role: Person['role'], title: string, add: string) => {
    const ps = intake.persons.filter(p => p.role === role)
    return (
      <div className="space-y-2"><h3 className="font-serif text-lg font-semibold">{title}</h3>
        {ps.map((p, i) => <PersonCard key={p.id} p={p} label={`${title.replace(/s$/, '')} ${ps.length > 1 ? i + 1 : ''}`} intake={intake} by={by} open={!filled(p)} onRemove={() => { patchIntake(intakeId, x => { x.persons = x.persons.filter(z => z.id !== p.id) }); update(q => { q.files = q.files.filter(f => f.personId !== p.id) }) }} />)}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => patchIntake(intakeId, x => { x.persons.push(emptyPerson({ role, relation: add })) })}><Plus size={14} />Add {add.toLowerCase()}</button>
      </div>
    )
  }
  return (
    <div>
      <div className="mb-4 rounded-xl border border-line bg-white p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-3 text-sm"><div><span className="font-semibold">Step {step + 1} of {STEPS.length}</span> <span className="text-slate2">· {S.title}</span></div>
          <div className="flex items-center gap-1 text-xs text-slate2" aria-live="polite"><Check size={13} className="text-emerald-600" />Saved on this device · {savedAt}</div></div>
        <Progress pct={pct} />
        <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Questionnaire steps">
          {STEPS.map((st, i) => <button type="button" key={st.id} role="tab" aria-selected={i === step} onClick={() => go(i)} className={cx('flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium', i === step ? 'border-brand bg-brand-lt' : 'border-line bg-white hover:bg-mist')}><span className={cx('flex h-5 w-5 items-center justify-center rounded-full text-[11px]', i === step ? 'bg-brand text-ink' : 'bg-mist')}>{i + 1}</span><span className="hidden sm:inline">{st.title.split(' &')[0].split(',')[0]}</span></button>)}
        </div>
      </div>
      <div className="card p-4 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold">{S.title}</h2>
        <p className="mb-5 mt-1 text-sm text-slate2">{S.intro}</p>
        {S.fields && <div className="grid gap-4 sm:grid-cols-2">{S.fields.map(f => <FieldBlock key={f.k} f={f} intake={intake} by={by} setAns={setAns} />)}</div>}
        {S.kind === 'subject' && (() => { const p = intake.persons.find(x => x.slot === 1); return p ? <PersonFields p={p} intakeId={intakeId} by={by} set={(k, v) => patchIntake(intakeId, x => { const q = x.persons.find(z => z.id === p.id); if (q) (q as any)[k] = v })} /> : null })()}
        {(S.kind === 'paternal' || S.kind === 'maternal') && <div className="space-y-2">{slotsFor(S.kind === 'paternal' ? PATERNAL : MATERNAL).map((p, i) => <PersonCard key={p.id} p={p} label={slotLabel(p.slot!)} intake={intake} by={by} open={i === 0 && !filled(p)} />)}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(S.kind === 'paternal' ? 16 : 17)}><UserPlus size={14} />Add another ancestor (2nd great-grandparents and beyond)</button></div>}
        {S.kind === 'family' && <div className="space-y-6">{family('spouse', 'Spouses', 'Spouse')}{family('child', 'Children', 'Child')}{family('sibling', 'Siblings', 'Sibling')}
          {intake.persons.filter(p => p.role === 'other' || (p.role === 'ancestor' && !p.slot)).length > 0 && <div className="space-y-2"><h3 className="font-serif text-lg font-semibold">Other relatives you added</h3>{intake.persons.filter(p => p.role === 'other' || (p.role === 'ancestor' && !p.slot)).map(p => <PersonCard key={p.id} p={p} label={p.relation || 'Relative'} intake={intake} by={by} onRemove={() => patchIntake(intakeId, x => { x.persons = x.persons.filter(z => z.id !== p.id) })} />)}</div>}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><UserPlus size={14} />Add another person</button></div>}
        {S.kind === 'review' && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2 text-center text-sm"><div className="rounded-lg bg-mist p-3"><div className="font-serif text-2xl font-semibold">{intake.persons.filter(filled).length}</div>people</div><div className="rounded-lg bg-mist p-3"><div className="font-serif text-2xl font-semibold">{nFiles}</div>files</div><div className="rounded-lg bg-mist p-3"><div className="font-serif text-2xl font-semibold">{pct}%</div>answered</div></div>
            <div><h3 className="mb-2 font-serif text-lg font-semibold">Family tree so far</h3><Pedigree intake={intake} onAdd={n => setAdding(n)} /></div>
            <div className="space-y-2 text-sm">{STEPS.filter(x => x.fields).map(st => { const items = st.fields!.filter(f => f.type !== 'files' && (Array.isArray(intake.answers[f.k]) ? intake.answers[f.k].length : intake.answers[f.k])); return (
              <div key={st.id} className="rounded-lg border border-line p-3"><div className="flex items-center justify-between"><b>{st.title}</b><button type="button" className="text-brand-dk underline" onClick={() => go(STEPS.indexOf(st))}>Edit</button></div>
                {items.length ? <ul className="mt-1 space-y-0.5 text-slate2">{items.slice(0, 4).map(f => <li key={f.k} className="truncate"><span className="font-medium text-ink">{f.label.slice(0, 48)}:</span> {Array.isArray(intake.answers[f.k]) ? `${intake.answers[f.k].length} item${intake.answers[f.k].length === 1 ? '' : 's'}` : String(intake.answers[f.k])}</li>)}{items.length > 4 && <li>and {items.length - 4} more answers</li>}</ul> : <p className="mt-1 text-slate2">Nothing entered, and that is fine.</p>}</div>) })}</div>
            <div className="rounded-lg bg-brand-lt p-3 text-sm">Nothing here is required. Submit now or come back later; your answers are saved on this device.</div>
            <button type="button" className="btn btn-primary w-full py-3 text-base" onClick={submit}>{staff ? 'Record this intake' : 'Send my family history to Alice'}</button>
          </div>)}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <button type="button" className="btn btn-ghost" disabled={step === 0} onClick={() => go(step - 1)}><ChevronLeft size={16} />Back</button>
        <span className="text-xs text-slate2">Saved automatically</span>
        {step < STEPS.length - 1 ? <button type="button" className="btn btn-primary" onClick={() => go(step + 1)}>{step === STEPS.length - 2 ? 'Review' : 'Next'}<ChevronRight size={16} /></button> : <span className="w-24" />}
      </div>
    </div>
  )
}
