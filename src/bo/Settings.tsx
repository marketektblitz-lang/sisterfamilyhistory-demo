import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Cloud, Plus, Trash2, Upload, Download, HardDrive, RefreshCw, Star } from 'lucide-react'
import { useStore, update, resetDemo, replaceState, getState } from '../lib/store'
import type { BackupDest, LineSlug, Pkg, State } from '../lib/types'
import { Badge, Confirm, Field, Modal, PageHeader, Switch, Tabs, useToast } from '../components/ui'
import { LINES } from '../lib/content'
import { unitLabel } from '../lib/calc'
import { download, fmtDate, fmtDateTime, localISODate, money2, uid } from '../lib/util'

const TABS = ['Business', 'Services & prices', 'Quotes & invoices', 'Payments', 'Integrations', 'Client portal', 'Notifications', 'Backup', 'Data'] as const
const Row = ({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) => <div className="flex items-center justify-between gap-4 border-b border-line py-3 last:border-0"><div><div className="text-sm font-medium">{label}</div>{sub && <div className="text-xs text-slate2">{sub}</div>}</div>{children}</div>
const stamp = (s?: string) => s ? fmtDateTime(s) : 'Never'

export default function SettingsPage() {
  const s = useStore(); const toast = useToast(); const [sp, setSp] = useSearchParams(); const requested = sp.get('tab') || ''; const tab = (TABS as readonly string[]).includes(requested) ? requested as (typeof TABS)[number] : 'Business'; const [reset, setReset] = useState(false); const st = s.settings
  const set = (fn: (x: typeof st) => void) => update(q => fn(q.settings))
  return (
    <div>
      <PageHeader title="Settings" sub="Less-used options live here. Everything saves automatically." />
      <Tabs tabs={TABS} value={tab} onChange={t => setSp({ tab: t })} />
      <div className="card max-w-4xl p-5">
        {tab === 'Business' && <div className="grid gap-3 sm:grid-cols-2"><Field label="Business name"><input className="inp" value={st.business.name} onChange={e => set(x => { x.business.name = e.target.value })} /></Field><Field label="Your name"><input className="inp" value={st.userName} onChange={e => set(x => { x.userName = e.target.value; x.business.owner = e.target.value })} /></Field><Field label="Location"><input className="inp" value={st.business.address} onChange={e => set(x => { x.business.address = e.target.value })} /></Field><Field label="Phone"><input className="inp" value={st.business.phone} onChange={e => set(x => { x.business.phone = e.target.value })} /></Field><Field label="Email"><input className="inp" value={st.business.email} onChange={e => set(x => { x.business.email = e.target.value })} /></Field><Field label="Hours"><input className="inp" value={st.business.hours} onChange={e => set(x => { x.business.hours = e.target.value })} /></Field>
          <Field label="Google Maps link" className="sm:col-span-2"><input className="inp" value={st.business.mapUrl} onChange={e => set(x => { x.business.mapUrl = e.target.value })} placeholder="https://maps.google.com/..." /></Field>
          <p className="sm:col-span-2 text-xs text-slate2">Address, phone, hours and this map link appear in the site footer and on the contact page as soon as you change them.</p></div>}
        {tab === 'Services & prices' && <Catalog />}
        {tab === 'Quotes & invoices' && <div className="grid gap-3 sm:grid-cols-2"><Field label="Quote number prefix"><input className="inp" value={st.quote.prefix} onChange={e => set(x => { x.quote.prefix = e.target.value })} /></Field><Field label="Quote valid for (days)"><input type="number" className="inp" value={st.quote.validDays} onChange={e => set(x => { x.quote.validDays = +e.target.value })} /></Field><Field label="Default retainer / deposit (%)"><input type="number" className="inp" value={st.quote.depositPct} onChange={e => set(x => { x.quote.depositPct = +e.target.value })} /></Field><Field label="Standard hourly rate ($)"><input type="number" className="inp" value={st.quote.hourly} onChange={e => set(x => { x.quote.hourly = +e.target.value })} /></Field><Field label="Quote terms (agreement text)" className="sm:col-span-2"><textarea rows={7} className="inp text-xs" value={st.quote.terms} onChange={e => set(x => { x.quote.terms = e.target.value })} /></Field><Field label="Invoice prefix"><input className="inp" value={st.invoice.prefix} onChange={e => set(x => { x.invoice.prefix = e.target.value })} /></Field><Field label="Payment terms (days)"><input type="number" className="inp" value={st.invoice.terms} onChange={e => set(x => { x.invoice.terms = +e.target.value })} /></Field><Field label="Invoice footer" className="sm:col-span-2"><textarea rows={2} className="inp" value={st.invoice.footer} onChange={e => set(x => { x.invoice.footer = e.target.value })} /></Field></div>}
        {tab === 'Integrations' && <Integrations />}
        {tab === 'Payments' && <div className="space-y-4"><div className="rounded-lg bg-mist p-3 text-sm">Connect a payment provider so clients can pay retainers and invoices from a link: Stripe or Square for cards, and ACH bank transfer. <b>Demo mode:</b> nothing is charged.</div>
          <div className="grid gap-3 sm:grid-cols-2"><Field label="Provider"><select className="inp" value={st.payments.provider} onChange={e => set(x => { x.payments.provider = e.target.value as typeof st.payments.provider; x.payments.connected = false })}><option>Stripe</option><option>Square</option><option>ACH only</option></select></Field>
            <Field label="Mode"><select className="inp" value={st.payments.mode} onChange={e => set(x => { x.payments.mode = e.target.value as 'Demo' | 'Live' })}><option>Demo</option><option disabled>Live (requires your real account)</option></select></Field>
            <Field label="Publishable key" className="sm:col-span-2"><input className="inp font-mono text-xs" value={st.payments.publishableKey} onChange={e => set(x => { x.payments.publishableKey = e.target.value })} /></Field></div>
          <Row label="Accept cards" sub="Pay page shows a card form (Stripe or Square)"><Switch label="Accept cards" checked={st.payments.acceptCard} onChange={v => set(x => { x.payments.acceptCard = v })} /></Row>
          <Row label="Accept ACH bank transfer" sub="Pay page shows bank account fields"><Switch label="Accept ACH" checked={st.payments.acceptAch} onChange={v => set(x => { x.payments.acceptAch = v })} /></Row>
          <div className="flex flex-wrap items-center gap-3"><button className="btn btn-dark" onClick={() => { set(x => { x.payments.connected = true }); toast(`${st.payments.provider} connection OK (demo mode)`) }}>Test connection</button>{st.payments.connected ? <Badge tone="green">Connected · {st.payments.provider} · Demo</Badge> : <Badge>Not connected</Badge>}</div></div>}
        {tab === 'Client portal' && <div><Row label="Client project page enabled" sub="Clients see status, deliverables and files from a private link"><Switch label="Portal enabled" checked={st.portal.enabled} onChange={v => set(x => { x.portal.enabled = v })} /></Row><Row label="Show family tree"><Switch label="Show tree" checked={st.portal.showTree} onChange={v => set(x => { x.portal.showTree = v })} /></Row><Row label="Show quotes, invoices and pay links"><Switch label="Show invoices" checked={st.portal.showInvoices} onChange={v => set(x => { x.portal.showInvoices = v })} /></Row><Row label="Show documents and uploads"><Switch label="Show files" checked={st.portal.showFiles} onChange={v => set(x => { x.portal.showFiles = v })} /></Row></div>}
        {tab === 'Notifications' && <div><Row label="New website inquiry" sub="Email me when someone fills in the contact form"><Switch label="New inquiry" checked={st.notify.newInquiry} onChange={v => set(x => { x.notify.newInquiry = v })} /></Row><Row label="Questionnaire submitted"><Switch label="Intake submitted" checked={st.notify.intakeSubmitted} onChange={v => set(x => { x.notify.intakeSubmitted = v })} /></Row><Row label="Quote accepted"><Switch label="Quote accepted" checked={st.notify.quoteAccepted} onChange={v => set(x => { x.notify.quoteAccepted = v })} /></Row><Row label="Invoice paid"><Switch label="Invoice paid" checked={st.notify.invoicePaid} onChange={v => set(x => { x.notify.invoicePaid = v })} /></Row></div>}
        {tab === 'Backup' && <Backup />}
        {tab === 'Data' && <div className="space-y-3 text-sm"><p className="text-slate2">All demo data is stored in this browser only.</p><div className="flex flex-wrap gap-2"><button className="btn btn-ghost" onClick={() => { download('sister-family-history-demo-data.json', JSON.stringify(s, null, 2), 'application/json'); toast('Data exported') }}>Export all data (JSON)</button><button className="btn btn-primary" onClick={() => setReset(true)}>Reset demo data</button></div></div>}
      </div>
      {reset && <Confirm title="Reset demo data?" body="All changes you made in this demo, including new inquiries, questionnaires and uploads, will be replaced with the original sample data." confirmLabel="Reset" onClose={() => setReset(false)} onConfirm={() => { resetDemo(); toast('Demo data reset') }} />}
    </div>
  )
}
function Catalog() {
  const s = useStore(); const toast = useToast(); const [e, setE] = useState<Pkg | null>(null); const [isNew, setIsNew] = useState(false); const [del, setDel] = useState(false)
  const save = () => { update(q => { const n = { ...e!, includes: e!.includes.filter(Boolean) }; if (isNew) q.settings.catalog.push(n); else q.settings.catalog = q.settings.catalog.map(p => p.id === n.id ? n : p) }); toast('Price list saved'); setE(null) }
  return (
    <div><div className="mb-3 flex items-center justify-between gap-2"><p className="text-sm text-slate2">These packages appear on the public Services page and in the quote builder.</p><button className="btn btn-primary btn-sm" onClick={() => { setIsNew(true); setE({ id: 'p' + uid(), line: 'research', name: '', desc: '', unit: 'flat', price: 0, includes: [], active: true }) }}><Plus size={14} />Add package</button></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm"><thead className="border-b border-line"><tr><th className="th">Package</th><th className="th">Service</th><th className="th text-right">Price</th><th className="th">Show</th><th className="th" /></tr></thead>
        <tbody className="divide-y divide-line">{s.settings.catalog.map(p => <tr key={p.id}><td className="td font-medium">{p.name}</td><td className="td">{LINES.find(l => l.slug === p.line)?.name}</td><td className="td text-right">{money2(p.price)} <span className="text-xs text-slate2">{unitLabel(p.unit)}</span></td><td className="td"><Switch label={`Show ${p.name}`} checked={p.active} onChange={v => update(q => { q.settings.catalog.find(z => z.id === p.id)!.active = v })} /></td><td className="td text-right"><button className="btn btn-ghost btn-sm" onClick={() => { setIsNew(false); setE({ ...p, includes: [...p.includes] }) }}>Edit</button></td></tr>)}</tbody></table></div>
      {e && !del && <Modal wide title={isNew ? 'Add package' : 'Edit package'} onClose={() => setE(null)} footer={<>{!isNew && <button className="btn btn-ghost mr-auto" onClick={() => setDel(true)}><Trash2 size={14} />Delete</button>}<button className="btn btn-ghost" onClick={() => setE(null)}>Cancel</button><button className="btn btn-primary" disabled={!e.name.trim()} onClick={save}>Save</button></>}>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Name" className="sm:col-span-2"><input className="inp" value={e.name} onChange={x => setE({ ...e, name: x.target.value })} /></Field><Field label="Service"><select className="inp" value={e.line} onChange={x => setE({ ...e, line: x.target.value as LineSlug })}>{LINES.map(l => <option key={l.slug} value={l.slug}>{l.name}</option>)}</select></Field><Field label="Billed as"><select className="inp" value={e.unit} onChange={x => setE({ ...e, unit: x.target.value as Pkg['unit'] })}>{['flat', 'hour', 'item', 'session'].map(u => <option key={u} value={u}>{unitLabel(u)}</option>)}</select></Field><Field label="Price ($)"><input type="number" step="any" className="inp" value={e.price} onChange={x => setE({ ...e, price: +x.target.value })} /></Field><Field label="Highlight as most popular"><div className="pt-1.5"><Switch label="Featured" checked={!!e.featured} onChange={v => setE({ ...e, featured: v })} /></div></Field><Field label="Description" className="sm:col-span-2"><textarea rows={2} className="inp" value={e.desc} onChange={x => setE({ ...e, desc: x.target.value })} /></Field><Field label="What is included (one per line)" className="sm:col-span-2"><textarea rows={4} className="inp" value={e.includes.join('\n')} onChange={x => setE({ ...e, includes: x.target.value.split('\n') })} /></Field></div></Modal>}
      {del && e && <Confirm title="Delete this package?" body="The package is removed from the price list. You can undo this for a few seconds." confirmLabel="Delete package" onClose={() => setDel(false)} onConfirm={() => { const snapshot = structuredClone(e); const at = s.settings.catalog.findIndex(p => p.id === e.id); update(q => { q.settings.catalog = q.settings.catalog.filter(p => p.id !== snapshot.id) }); setE(null); setDel(false); toast('Package removed', { label: 'Undo', fn: () => update(q => { if (!q.settings.catalog.some(p => p.id === snapshot.id)) q.settings.catalog.splice(Math.max(0, at), 0, snapshot) }) }) }} />}
    </div>
  )
}
const TARGETS = ['Google Drive', 'Dropbox', 'Own server'] as const
function Dest({ k, title }: { k: 'primary' | 'secondary'; title: string }) {
  const s = useStore(); const toast = useToast(); const d = s.settings.backup[k]
  const set = (fn: (x: BackupDest) => void) => update(q => fn(q.settings.backup[k]))
  return (
    <div className="rounded-xl border border-line p-4"><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2 font-semibold">{d.target === 'Own server' ? <HardDrive size={17} /> : <Cloud size={17} />}{title}</div>{d.connected ? <Badge tone="green">Connected · Demo</Badge> : <Badge>Not connected</Badge>}</div>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Destination"><select className="inp" value={d.target} onChange={e => set(x => { x.target = e.target.value as BackupDest['target']; x.connected = false })}>{TARGETS.map(t => <option key={t}>{t}</option>)}</select></Field><Field label="Schedule"><select className="inp" value={d.schedule} onChange={e => set(x => { x.schedule = e.target.value as BackupDest['schedule'] })}>{['Daily', 'Weekly', 'Manual'].map(t => <option key={t}>{t}</option>)}</select></Field>
        <Field label={d.target === 'Own server' ? 'Server address (SFTP / WebDAV)' : 'Folder'} className="sm:col-span-2"><input className="inp" value={d.path} onChange={e => set(x => { x.path = e.target.value })} placeholder={d.target === 'Own server' ? 'sftp://backup.example.com/sfh' : '/Sister Family History/Backups'} /></Field></div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><button className={d.connected ? 'btn btn-ghost btn-sm' : 'btn btn-dark btn-sm'} onClick={() => { set(x => { x.connected = !x.connected }); toast(d.connected ? `${d.target} disconnected` : `${d.target} connected (demo)`) }}>{d.connected ? 'Disconnect' : `Connect ${d.target}`}</button><span className="text-xs text-slate2">Last backup: {stamp(d.last)}</span></div></div>
  )
}
function Backup() {
  const s = useStore(); const toast = useToast(); const fileRef = useRef<HTMLInputElement>(null); const [restore, setRestore] = useState<State | null>(null); const b = s.settings.backup
  const run = () => {
    const ready = [b.primary, b.secondary].filter(d => d.connected); if (!ready.length) { toast('Connect at least one destination first'); return }
    const size = Math.max(1, Math.round(JSON.stringify(getState()).length / 1024)); const now = new Date().toISOString()
    update(q => { ready.forEach(d => q.backups.unshift({ id: 'b' + uid(), date: now, target: d.target, sizeKb: size, status: 'OK' })); if (b.primary.connected) q.settings.backup.primary.last = now; if (b.secondary.connected) q.settings.backup.secondary.last = now })
    toast(`Backed up to ${ready.map(d => d.target).join(' and ')} (demo)`)
  }
  const onFile = (f?: File) => { if (!f) return; f.text().then(t => { try { const j = JSON.parse(t); if (j.v === 1 && j.contacts) setRestore(j); else toast('That file is not a backup from this app') } catch { toast('Could not read that file') } }) }
  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-mist p-3 text-sm">Your client data is backed up to <b>two separate places</b> so one failure never loses a family’s history. <b>Demo mode:</b> connections are simulated; the downloadable backup file is real.</div>
      <div className="grid gap-4 md:grid-cols-2"><Dest k="primary" title="Primary backup" /><Dest k="secondary" title="Second backup" /></div>
      <Row label="Encrypt backups" sub="Backups are encrypted before they leave this device"><Switch label="Encrypt backups" checked={b.encrypt} onChange={v => update(q => { q.settings.backup.encrypt = v })} /></Row>
      <div className="flex flex-wrap gap-2"><button className="btn btn-primary" onClick={run}><Cloud size={15} />Back up now (both)</button><button className="btn btn-ghost" onClick={() => { download(`sister-family-history-backup-${localISODate()}.json`, JSON.stringify(getState()), 'application/json'); toast('Backup file downloaded') }}><Download size={15} />Download backup file</button><button className="btn btn-ghost" onClick={() => fileRef.current?.click()}><Upload size={15} />Restore from file</button><input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" aria-label="Restore backup file" onChange={e => { onFile(e.target.files?.[0]); e.target.value = '' }} /></div>
      <div><h3 className="mb-2 font-semibold">Backup history</h3><div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead className="border-b border-line"><tr><th className="th">When</th><th className="th">Destination</th><th className="th">Size</th><th className="th">Result</th></tr></thead><tbody className="divide-y divide-line">{s.backups.slice(0, 8).map(r => <tr key={r.id}><td className="td">{stamp(r.date)}</td><td className="td">{r.target}</td><td className="td">{r.sizeKb} KB</td><td className="td"><Badge tone="green">{r.status}</Badge></td></tr>)}</tbody></table></div></div>
      {restore && <Confirm title="Restore from this backup?" body={`This replaces everything in the demo with the backup (${restore.contacts.length} clients, ${restore.projects.length} projects). Uploaded file contents are not part of the backup file.`} confirmLabel="Restore" onClose={() => setRestore(null)} onConfirm={() => { replaceState(restore); toast('Backup restored') }} />}
    </div>
  )
}

function Integrations() {
  const s = useStore(); const toast = useToast(); const g = s.settings.google; const b = s.settings.business
  const setG = (fn: (x: typeof g) => void) => update(q => fn(q.settings.google))
  const setB = (fn: (x: typeof b) => void) => update(q => fn(q.settings.business))
  const [connect, setConnect] = useState(false)
  const [draft, setDraft] = useState({ placeId: '', profileUrl: '' })
  const openConnect = () => { setDraft({ placeId: g.placeId, profileUrl: g.profileUrl }); setConnect(true) }
  const doConnect = () => { setG(x => { x.connected = true; x.connectedAt = new Date().toISOString(); x.placeId = draft.placeId; x.profileUrl = draft.profileUrl }); setConnect(false); toast('Google Business Profile connected (demo)') }
  const refresh = () => { setG(x => { x.lastRefresh = new Date().toISOString() }); toast('Reviews refreshed (demo). Sample reviews are shown until a live Google profile is connected.') }
  const avg = s.reviews.length ? (s.reviews.reduce((a, r) => a + r.rating, 0) / s.reviews.length) : 0
  return (
    <div className="space-y-8">
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><h2 className="font-serif text-lg font-semibold">Google Business Profile</h2>{g.connected ? <Badge tone="green">Connected · Demo</Badge> : <Badge>Not connected</Badge>}</div>
        <p className="mb-4 text-sm text-slate2">Connect a listing to show live reviews on the public site. This demo uses clearly fictional sample reviews until a real Place ID and profile URL are saved. Connecting here does not call Google.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Place ID"><input className="inp" value={g.placeId} onChange={e => setG(x => { x.placeId = e.target.value })} placeholder="ChIJ… (optional until you have one)" /></Field>
          <Field label="Google profile URL"><input className="inp" value={g.profileUrl} onChange={e => setG(x => { x.profileUrl = e.target.value })} placeholder="https://maps.google.com/…" /></Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {g.connected ? <button className="btn btn-ghost" onClick={() => { setG(x => { x.connected = false; x.connectedAt = undefined }); toast('Disconnected') }}>Disconnect</button> : <button className="btn btn-primary" onClick={openConnect}>Connect Google</button>}
          <button className="btn btn-ghost" onClick={refresh}><RefreshCw size={14} />Refresh reviews</button>
        </div>
        {g.lastRefresh && <p className="mt-2 text-xs text-slate2">Last refreshed {new Date(g.lastRefresh).toLocaleString()}</p>}
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Show reviews on the website</h3>
        <Row label="Show the Google reviews section on the home page"><Switch label="Show reviews on the site" checked={g.showOnSite} onChange={v => setG(x => { x.showOnSite = v })} /></Row>
        <div className="grid gap-3 sm:grid-cols-2 mt-3">
          <Field label="Minimum stars to display"><select className="inp" value={g.minStars} onChange={e => setG(x => { x.minStars = +e.target.value })}>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}+ stars</option>)}</select></Field>
          <Field label="How many reviews to show"><select className="inp" value={g.showCount} onChange={e => setG(x => { x.showCount = +e.target.value })}>{[3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}</select></Field>
        </div>
      </div>
      <div>
        <h3 className="mb-1 font-semibold">Google business information</h3>
        <p className="mb-3 text-sm text-slate2">These details also live under Business. They feed the public footer and contact page.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Address"><input className="inp" value={b.address} onChange={e => setB(x => { x.address = e.target.value })} /></Field>
          <Field label="Phone"><input className="inp" value={b.phone} onChange={e => setB(x => { x.phone = e.target.value })} /></Field>
          <Field label="Hours"><input className="inp" value={b.hours} onChange={e => setB(x => { x.hours = e.target.value })} /></Field>
          <Field label="Map link"><input className="inp" value={b.mapUrl} onChange={e => setB(x => { x.mapUrl = e.target.value })} /></Field>
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">Reviews</h3><span className="text-sm text-slate2">{avg.toFixed(1)} average · {s.reviews.length} sample reviews</span></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead className="border-b border-line"><tr><th className="th">Reviewer</th><th className="th">Stars</th><th className="th">Date</th><th className="th">Review</th></tr></thead>
          <tbody className="divide-y divide-line">{s.reviews.map(r => <tr key={r.id}><td className="td font-medium">{r.author}{r.fictional && <span className="block text-[10px] uppercase text-slate2">Sample</span>}</td><td className="td">{r.rating} / 5</td><td className="td">{fmtDate(r.date)}</td><td className="td">{r.text}</td></tr>)}</tbody></table></div>
      </div>
      {connect && <Modal title="Connect Google Business Profile" onClose={() => setConnect(false)} footer={<><button className="btn btn-ghost" onClick={() => setConnect(false)}>Cancel</button><button className="btn btn-primary" onClick={doConnect}>Connect (demo)</button></>}>
        <p className="text-sm">In production this would sign you into Google and request access to your Business Profile. In this demo, connecting marks the integration as connected and keeps the sample reviews on the site until a real Place ID and profile URL are saved.</p>
        <div className="mt-3 grid gap-3"><Field label="Place ID"><input className="inp" value={draft.placeId} onChange={e => setDraft(d => ({ ...d, placeId: e.target.value }))} /></Field><Field label="Profile URL"><input className="inp" value={draft.profileUrl} onChange={e => setDraft(d => ({ ...d, profileUrl: e.target.value }))} /></Field></div>
      </Modal>}
    </div>
  )
}

void Star
void fmtDate
