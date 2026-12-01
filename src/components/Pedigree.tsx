import { useEffect, useRef } from 'react'
import { Plus } from 'lucide-react'
import type { Intake, Person } from '../lib/types'
import { bySlot, filled, lifeSpan, personFull, shortSlot } from '../lib/genea'
import { cx } from '../lib/util'

function Box({ p, slot, onAdd, onSelect }: { p?: Person; slot: number; onAdd?: (n: number) => void; onSelect?: (p: Person) => void }) {
  const has = filled(p)
  if (!has) return <button type="button" onClick={() => onAdd?.(slot)} className="flex h-[58px] w-44 shrink-0 items-center justify-center gap-1 rounded-lg border border-dashed border-line bg-white px-2 text-xs text-slate2 hover:border-brand hover:text-ink"><Plus size={12} />Add {shortSlot(slot).toLowerCase()}</button>
  return (
    <button type="button" onClick={() => onSelect?.(p!)} className={cx('h-[58px] w-44 shrink-0 rounded-lg border px-2.5 py-1.5 text-left hover:shadow-sm', slot % 2 === 0 || slot === 1 ? 'border-sky-200 bg-sky-50/60' : 'border-amber-200 bg-brand-lt/70')}>
      <div className="truncate text-[13px] font-semibold leading-tight">{personFull(p) || 'Name not yet known'}</div>
      <div className="truncate text-[11px] text-slate2">{lifeSpan(p) || shortSlot(slot)}{p?.birthPlace ? ' · ' + p.birthPlace.split(',')[0] : ''}</div>
      <div className="truncate text-[10px] uppercase tracking-wide text-slate2/80">{shortSlot(slot)} · #{slot}</div>
    </button>
  )
}
function Node({ i, slot, depth, max, onAdd, onSelect }: { i: Intake; slot: number; depth: number; max: number; onAdd?: (n: number) => void; onSelect?: (p: Person) => void }) {
  return (
    <div className="flex items-center">
      <Box p={bySlot(i, slot)} slot={slot} onAdd={onAdd} onSelect={onSelect} />
      {depth < max && (
        <div className="relative ml-5 flex flex-col">
          <span className="absolute -left-5 top-1/2 w-5 border-t border-slate2/40" />
          <span className="absolute left-0 top-[25%] bottom-[25%] border-l border-slate2/40" />
          {[slot * 2, slot * 2 + 1].map(c => <div key={c} className="relative py-1 pl-5"><span className="absolute left-0 top-1/2 w-5 border-t border-slate2/40" /><Node i={i} slot={c} depth={depth + 1} max={max} onAdd={onAdd} onSelect={onSelect} /></div>)}
        </div>
      )}
    </div>
  )
}
export function Pedigree({ intake, onAdd, onSelect, max = 3 }: { intake: Intake; onAdd?: (n: number) => void; onSelect?: (p: Person) => void; max?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = ref.current; if (e) e.scrollTop = Math.max(0, (e.scrollHeight - e.clientHeight) / 2 - 20) }, [])
  return (
    <div className="rounded-xl border border-line bg-white p-3">
      <div ref={ref} className="max-h-[460px] overflow-auto pb-2" role="group" aria-label="Pedigree chart"><div className="min-w-max"><Node i={intake} slot={1} depth={0} max={max} onAdd={onAdd} onSelect={onSelect} /></div></div>
      <p className="mt-1 text-xs text-slate2">Built from the intake answers. Numbers follow the standard pedigree numbering (1 = subject, 2 = father, 3 = mother, 4–7 grandparents, 8–15 great-grandparents). Blue = men, orange = women. Tap a person for details.</p>
    </div>
  )
}
