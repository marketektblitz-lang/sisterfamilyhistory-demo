import { useEffect, useRef, type ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import type { Intake, Person } from '../lib/types'
import { bySlot, filled, lifeSpan, personEvents, personFull, shortSlot } from '../lib/genea'
import { cx } from '../lib/util'

function isMale(p?: Person, slot = 0) {
  if (p?.sex === 'Male') return true
  if (p?.sex === 'Female') return false
  return slot === 1 ? true : slot % 2 === 0
}

function Box({ p, slot, onAdd, onSelect, compact }: { p?: Person; slot: number; onAdd?: (n: number) => void; onSelect?: (p: Person) => void; compact?: boolean }) {
  const has = filled(p)
  const male = isMale(p, slot)
  const w = compact ? 'w-full max-w-[5.5rem] sm:max-w-[6.5rem]' : 'w-full max-w-[9.5rem]'
  const h = compact ? 'h-[52px] sm:h-[58px]' : 'h-[66px] sm:h-[74px]'
  if (!has) {
    if (!onAdd) return <div className={cx(w, h, 'shrink-0 rounded-lg border border-dashed border-line bg-white/60')} />
    return <button type="button" onClick={() => onAdd(slot)} className={cx(w, h, 'flex shrink-0 items-center justify-center gap-0.5 rounded-lg border border-dashed border-line bg-white px-1 text-[10px] text-slate2 hover:border-brand hover:text-ink')}><Plus size={11} /><span className="truncate">{compact ? 'Add' : 'Add ' + shortSlot(slot).toLowerCase()}</span></button>
  }
  return (
    <button type="button" onClick={() => onSelect?.(p!)} className={cx(w, h, 'shrink-0 rounded-lg border px-1.5 py-1 text-left hover:shadow-sm', male ? 'border-sky-200 bg-sky-50/70' : 'border-amber-200 bg-brand-lt/80')}>
      <div className={cx('truncate font-semibold leading-tight', compact ? 'text-[10px] sm:text-[11px]' : 'text-[12px] sm:text-[13px]')}>{personFull(p) || 'Name not yet known'}</div>
      <div className={cx('truncate text-slate2', compact ? 'text-[9px]' : 'text-[10px] sm:text-[11px]')}>{lifeSpan(p) || shortSlot(slot)}</div>
      {!compact && <div className="truncate text-[10px] uppercase tracking-wide text-slate2/80">{shortSlot(slot)}</div>}
    </button>
  )
}

function Chart({ i, max, onAdd, onSelect }: { i: Intake; max: number; onAdd?: (n: number) => void; onSelect?: (p: Person) => void }) {
  const cols = 2 ** max
  const gens: number[][] = []
  for (let g = max; g >= 0; g--) gens.push(Array.from({ length: 2 ** g }, (_, k) => 2 ** g + k))
  return (
    <div className="inline-block" style={{ minWidth: `max(100%, ${cols * 4.4}rem)` }}>
      {gens.map((slots, gi) => {
        const span = cols / slots.length
        const compact = slots.length >= 8
        return (
          <div key={slots[0]}>
            {gi > 0 && (
              <div className="grid" style={{ gridTemplateColumns: `repeat(${slots.length}, 1fr)` }}>
                {slots.map(n => (
                  <div key={n} className="relative h-3 sm:h-4">
                    <span className="absolute left-1/4 right-1/4 top-0 border-t border-slate2/40" />
                    <span className="absolute left-1/2 top-0 h-full border-l border-slate2/40" />
                  </div>
                ))}
              </div>
            )}
            <div className="grid items-end" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {slots.map((n, idx) => (
                <div key={n} className="flex justify-center px-0.5" style={{ gridColumn: `${idx * span + 1} / span ${span}` }}>
                  <Box p={bySlot(i, n)} slot={n} onAdd={onAdd} onSelect={onSelect} compact={compact} />
                </div>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function treeDepth(intake: Intake): number {
  const slots = intake.persons.filter(filled).map(p => p.slot || 0)
  if (slots.some(n => n >= 16)) return 4
  if (slots.some(n => n >= 8)) return 3
  if (slots.some(n => n >= 4)) return 2
  return 1
}

export function Pedigree({ intake, onAdd, onSelect, max }: { intake: Intake; onAdd?: (n: number) => void; onSelect?: (p: Person) => void; max?: number }) {
  const depth = max ?? treeDepth(intake)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const e = ref.current; if (!e) return
    e.scrollLeft = Math.max(0, (e.scrollWidth - e.clientWidth) / 2)
  }, [intake.id, depth])
  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <div ref={ref} className="overflow-auto pb-2" role="group" aria-label="Pedigree chart">
        <div className="px-1 py-2"><Chart i={intake} max={depth} onAdd={onAdd} onSelect={onSelect} /></div>
      </div>
      <p className="mt-1 text-xs text-slate2">Numbers follow standard pedigree numbering (1 = the starting person, 2 = father, 3 = mother, 4–7 grandparents, 8–15 great-grandparents, 16–31 great-great-grandparents). Blue = men, orange = women. Tap a person for details. On a small screen, swipe sideways to see more of the chart.</p>
    </div>
  )
}

export function PersonDetail({ person, onClose, footer }: { person: Person; onClose: () => void; footer?: ReactNode }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f) }, [onClose])
  const ev = personEvents(person)
  const rows: [string, string][] = [
    ['Also known as', [person.maiden && person.maiden !== person.surname ? `née ${person.maiden}` : '', person.aliases].filter(Boolean).join(' · ')],
    ['Born', [person.birthDate, person.birthPlace].filter(Boolean).join(' · ')],
    ['Married', [person.marriageDate, person.spouseName && `to ${person.spouseName}`, person.marriagePlace].filter(Boolean).join(' · ')],
    ['Died', [person.deathDate, person.deathPlace].filter(Boolean).join(' · ')],
    ['Burial', person.burial],
    ['Occupation', person.occupation],
    ['Religion', person.religion],
    ['Military', person.military],
    ['Immigration', person.immigration],
    ['Naturalization', person.naturalization],
    ['Places lived', person.residences],
    ['How sure', person.confidence],
  ]
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="person-detail-title">
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-slate2">{person.relation || (person.slot ? shortSlot(person.slot) : person.role)}</div>
            <h2 id="person-detail-title" className="font-serif text-2xl font-semibold">{personFull(person) || 'Name not yet known'}</h2>
            <p className="text-sm text-slate2">{lifeSpan(person)}</p>
          </div>
          <button className="rounded p-1 hover:bg-mist" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>
        <dl className="mt-4 space-y-2 text-sm">{rows.filter(([, v]) => v).map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr] gap-2"><dt className="text-slate2">{k}</dt><dd>{v}</dd></div>)}</dl>
        {ev.length > 0 && <div className="mt-4"><h3 className="mb-2 text-sm font-semibold">Life events</h3><ul className="space-y-1.5 text-sm">{ev.map((e, i) => <li key={i} className="flex gap-3"><span className="w-16 shrink-0 text-slate2">{e.year || e.when || '—'}</span><span>{e.text}</span></li>)}</ul></div>}
        {person.notes && <p className="mt-4 text-sm text-slate2">{person.notes}</p>}
        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </div>
  )
}

export function FamilyTimeline({ intake, onSelect }: { intake: Intake; onSelect?: (p: Person) => void }) {
  const ev = intake.persons.filter(filled).flatMap(p => personEvents(p).filter(e => e.year || e.when).map(e => ({ ...e, p })))
    .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || personFull(a.p).localeCompare(personFull(b.p)))
  if (ev.length === 0) return <div className="rounded-xl border border-line bg-white p-6 text-center text-sm text-slate2">No dated events yet. Add birth, marriage, immigration or death dates to build a timeline.</div>
  return (
    <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
      <h3 className="font-serif text-lg font-semibold">Family timeline</h3>
      <p className="mb-4 text-sm text-slate2">Life events drawn from the tree. Tap a person to read more.</p>
      <ol className="relative space-y-0 border-l border-brand/40 pl-5">
        {ev.map((e, i) => (
          <li key={i} className="relative py-2.5">
            <span className="absolute -left-[25px] top-3.5 h-2.5 w-2.5 rounded-full border-2 border-brand bg-white" />
            <button type="button" className="w-full rounded-lg text-left hover:bg-mist" onClick={() => onSelect?.(e.p)}>
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-semibold text-brand-dk">{e.year || e.when || 'Date unknown'}</span>
                <span className="font-medium">{personFull(e.p)}</span>
              </div>
              <div className="text-sm text-slate2">{e.text}{e.when && e.year && e.when !== String(e.year) ? ` · ${e.when}` : ''}</div>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function GenerationList({ intake, onSelect, onAdd }: { intake: Intake; onSelect?: (p: Person) => void; onAdd?: (n: number) => void }) {
  const depth = treeDepth(intake)
  const gens: { label: string; slots: number[] }[] = [
    { label: 'Starting person', slots: [1] },
    { label: 'Parents', slots: [2, 3] },
    { label: 'Grandparents', slots: [4, 5, 6, 7] },
    { label: 'Great-grandparents', slots: [8, 9, 10, 11, 12, 13, 14, 15] },
    { label: 'Great-great-grandparents', slots: Array.from({ length: 16 }, (_, i) => i + 16) },
  ].filter((_, i) => i <= depth)
  return (
    <div className="space-y-4">
      {gens.map(g => (
        <div key={g.label}>
          <h3 className="mb-2 text-sm font-semibold text-slate2">{g.label}</h3>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {g.slots.map(n => {
              const p = bySlot(intake, n)
              const has = filled(p)
              return (
                <button key={n} type="button" onClick={() => has ? onSelect?.(p!) : onAdd?.(n)} className={cx('rounded-lg border p-3 text-left text-sm', has ? (isMale(p, n) ? 'border-sky-200 bg-sky-50/70' : 'border-amber-200 bg-brand-lt/80') : 'border-dashed border-line text-slate2')}>
                  <div className="text-[10px] uppercase tracking-wide text-slate2">{shortSlot(n)}</div>
                  <div className="font-medium">{has ? personFull(p) : onAdd ? 'Add this person' : 'Not yet known'}</div>
                  {has && <div className="text-xs text-slate2">{lifeSpan(p)}</div>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
