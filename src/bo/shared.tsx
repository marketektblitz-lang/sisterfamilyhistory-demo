import { useState } from 'react'
import { useStore, update } from '../lib/store'
import { logActivity } from '../lib/calc'
import { Avatar, Badge, Field, Modal } from '../components/ui'
import { fmtDate } from '../lib/util'
import type { Activity } from '../lib/types'

export function ActivityPanel({ entity, entityId, also }: { entity: Activity['entity']; entityId: string; also?: { entity: Activity['entity']; id: string }[] }) {
  const s = useStore(); const [text, setText] = useState(''); const [kind, setKind] = useState<'note' | 'call' | 'email' | 'meeting'>('note')
  const items = s.activity.filter(a => (a.entity === entity && a.entityId === entityId) || (also || []).some(x => x.entity === a.entity && x.id === a.entityId))
  return (
    <div>
      <form className="mb-4 flex flex-col gap-2 sm:flex-row" onSubmit={e => { e.preventDefault(); if (!text.trim()) return; update(st => logActivity(st, entity, entityId, text.trim(), kind)); setText('') }}>
        <select className="inp sm:w-32" value={kind} onChange={e => setKind(e.target.value as typeof kind)} aria-label="Activity type"><option value="note">Note</option><option value="call">Call</option><option value="email">Email</option><option value="meeting">Meeting</option></select>
        <input className="inp flex-1" placeholder="Log a note, call or meeting…" value={text} onChange={e => setText(e.target.value)} />
        <button className="btn btn-dark">Add</button>
      </form>
      <ul className="space-y-3">{items.map(a => <li key={a.id} className="flex gap-3 text-sm"><Avatar name={a.by} /><div><div>{a.text}</div><div className="mt-0.5 flex items-center gap-2 text-xs text-slate2"><Badge>{a.kind}</Badge>{a.by} · {fmtDate(a.date)}</div></div></li>)}{items.length === 0 && <li className="text-sm text-slate2">No activity yet. Add the first note above.</li>}</ul>
    </div>
  )
}
export const LINE_NAME: Record<string, string> = { research: 'Genealogy research', tree: 'Family tree support', mediation: 'Family history mediation', preservation: 'Preservation', retrieval: 'Record retrieval' }
export function CopyLink({ url, title, onClose, body }: { url: string; title: string; onClose: () => void; body?: string }) {
  const [c, setC] = useState(false)
  return (
    <Modal title={title} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}>
      <div className="space-y-3 text-sm"><p className="text-slate2">{body || 'Send this link to your client. It opens directly. No login needed.'}</p>
        <Field label="Link"><input readOnly className="inp font-mono text-xs" value={url} onFocus={e => e.currentTarget.select()} /></Field>
        <div className="flex flex-wrap gap-2"><button className="btn btn-dark btn-sm" onClick={() => { navigator.clipboard?.writeText(url).catch(() => {}); setC(true) }}>{c ? 'Copied ✓' : 'Copy link'}</button><a className="btn btn-ghost btn-sm" href={url} target="_blank" rel="noreferrer">Open as client</a></div></div>
    </Modal>
  )
}
export const clientUrl = (path: string) => `${location.origin}${location.pathname}#${path}`
