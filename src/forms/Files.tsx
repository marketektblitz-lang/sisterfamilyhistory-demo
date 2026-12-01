import { useRef, useState } from 'react'
import { FileText, Image as Img, Paperclip, Trash2, Download, Upload } from 'lucide-react'
import { useStore, update } from '../lib/store'
import { getBlob, putBlob } from '../lib/blobs'
import { DOC_TYPES } from './schema'
import { download, kb, today, uid } from '../lib/util'
import { useToast } from '../components/ui'
import { logActivity } from '../lib/calc'
import type { FileItem } from '../lib/types'

export async function openFile(f: FileItem) {
  const b = f.hasBlob ? await getBlob(f.id) : undefined
  if (b) download(f.name, b)
  else download(f.name.replace(/\.[a-z0-9]+$/i, '') + '-demo-copy.txt', `Demo copy of "${f.name}" (${f.label}).\nThis sample file was part of the seeded demo data; files uploaded in this demo are stored in your browser and download as the original.`)
}
export const FileChip = ({ f, onRemove }: { f: FileItem; onRemove?: () => void }) => (
  <li className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
    {f.type.startsWith('image') ? <Img size={16} className="shrink-0 text-brand-dk" /> : <FileText size={16} className="shrink-0 text-brand-dk" />}
    <div className="min-w-0 flex-1"><div className="truncate font-medium">{f.name}</div><div className="text-xs text-slate2">{f.label} · {kb(f.size / 1024)} · {f.by}</div></div>
    <button type="button" aria-label={`Download ${f.name}`} className="rounded p-1.5 hover:bg-mist" onClick={() => openFile(f)}><Download size={15} /></button>
    {onRemove && <button type="button" aria-label={`Remove ${f.name}`} className="rounded p-1.5 hover:bg-mist" onClick={onRemove}><Trash2 size={15} /></button>}
  </li>
)
export function Files({ intakeId, field, personId, by = 'Client', compact }: { intakeId: string; field?: string; personId?: string; by?: string; compact?: boolean }) {
  const s = useStore(); const toast = useToast(); const ref = useRef<HTMLInputElement>(null); const [type, setType] = useState(DOC_TYPES[0]); const [drag, setDrag] = useState(false)
  const it = s.intakes.find(x => x.id === intakeId)
  const list = s.files.filter(f => f.intakeId === intakeId && (personId ? f.personId === personId : !f.personId && f.field === field))
  const add = async (fl: FileList | null) => {
    if (!fl || !fl.length) return
    const items: FileItem[] = []
    for (const f of Array.from(fl)) { const id = 'f' + uid(); await putBlob(id, f); items.push({ id, field, personId, name: f.name, size: f.size, type: f.type || 'application/octet-stream', date: today(), label: type, note: '', by, intakeId, contactId: it?.contactId, hasBlob: true }) }
    update(q => { q.files.push(...items); const x = q.intakes.find(z => z.id === intakeId); if (x) { x.updatedAt = new Date().toISOString(); if (x.status === 'Not started') x.status = 'In progress'; if (x.contactId) logActivity(q, 'contact', x.contactId, `${by} uploaded ${items.length} file${items.length > 1 ? 's' : ''}: ${items.map(i => i.name).join(', ')}.`, 'system', by) } })
    toast(`${items.length} file${items.length > 1 ? 's' : ''} uploaded`)
    if (ref.current) ref.current.value = ''
  }
  return (
    <div className={compact ? 'mt-3' : ''}>
      <div onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files) }}
        className={`rounded-xl border-2 border-dashed p-3 ${drag ? 'border-brand bg-brand-lt' : 'border-line bg-mist'}`}>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select aria-label="Document type" className="inp sm:w-64" value={type} onChange={e => setType(e.target.value)}>{DOC_TYPES.map(d => <option key={d}>{d}</option>)}</select>
          <input ref={ref} type="file" multiple accept="image/*,.pdf,.txt,.doc,.docx,.ged,.gedcom,.csv" className="sr-only" id={`up-${intakeId}-${field || personId}`} onChange={e => add(e.target.files)} />
          <label htmlFor={`up-${intakeId}-${field || personId}`} className="btn btn-ghost cursor-pointer"><Upload size={15} />Choose photos or documents</label>
          <span className="text-xs text-slate2">or drop files here</span>
        </div>
      </div>
      {list.length > 0 && <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">{list.map(f => <FileChip key={f.id} f={f} onRemove={() => update(q => { q.files = q.files.filter(z => z.id !== f.id) })} />)}</ul>}
      {list.length === 0 && <p className="mt-1.5 flex items-center gap-1 text-xs text-slate2"><Paperclip size={12} />No files added yet. Optional.</p>}
    </div>
  )
}
