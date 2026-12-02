import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Printer, Link2, Trash2 } from 'lucide-react'
import { useStore, update } from '../lib/store'
import type { Invoice, QItem } from '../lib/types'
import { Badge, Confirm, Field, Modal, PageHeader, Stat, Table, statusTone, useToast } from '../components/ui'
import { ActivityPanel, CopyLink, clientUrl } from './shared'
import { clientLabel, invStatus, invTotal, lineTotal, logActivity, nextNumber, unitLabel } from '../lib/calc'
import { addDays, fmtDate, fmtShort, money, money2, today, uid } from '../lib/util'

export default function Invoices() {
  const s = useStore(); const nav = useNavigate(); const [sp, setSp] = useSearchParams(); const [f, setF] = useState('All')
  const list = [...s.invoices].filter(i => f === 'All' || invStatus(i) === f).sort((a, b) => b.issue.localeCompare(a.issue))
  const sum = (st: string) => s.invoices.filter(i => invStatus(i) === st).reduce((a, i) => a + invTotal(i), 0)
  return (
    <div>
      <PageHeader title="Invoices" sub="Retainers, balances and progress billing, with a pay page for each." actions={<button className="btn btn-primary" onClick={() => setSp({ new: '1' })}><Plus size={16} />New invoice</button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4"><Stat label="Draft" value={money(sum('Draft'))} onClick={() => setF('Draft')} /><Stat label="Outstanding" value={money(sum('Sent'))} onClick={() => setF('Sent')} /><Stat label="Overdue" value={money(sum('Overdue'))} onClick={() => setF('Overdue')} /><Stat label="Paid" value={money(sum('Paid'))} onClick={() => setF('Paid')} /></div>
      <div className="mb-3 flex flex-wrap gap-2">{['All', 'Draft', 'Sent', 'Overdue', 'Paid'].map(x => <button key={x} onClick={() => setF(x)} className={`rounded-full border px-3 py-1 text-sm ${f === x ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>{x}</button>)}</div>
      <Table><thead className="border-b border-line"><tr><th className="th">Invoice</th><th className="th">Client</th><th className="th">Issued</th><th className="th">Due</th><th className="th text-right">Amount</th><th className="th">Status</th></tr></thead>
        <tbody className="divide-y divide-line">{list.map(i => <tr key={i.id} className="cursor-pointer hover:bg-mist/60" onClick={() => nav(`/app/invoices/${i.id}`)}><td className="td"><Link to={`/app/invoices/${i.id}`} className="font-semibold text-brand-dk" onClick={e => e.stopPropagation()}>{i.number}</Link><div className="max-w-72 truncate text-xs text-slate2">{i.label}</div></td><td className="td">{clientLabel(s, i.contactId)}</td><td className="td">{fmtShort(i.issue)}</td><td className="td">{fmtShort(i.due)}</td><td className="td text-right font-medium">{money(invTotal(i))}</td><td className="td"><Badge tone={statusTone(invStatus(i))}>{invStatus(i)}</Badge></td></tr>)}</tbody></Table>
      {sp.get('new') && <NewInvoice onClose={() => setSp({})} project={sp.get('project') || ''} />}
    </div>
  )
}
function NewInvoice({ onClose, project }: { onClose: () => void; project: string }) {
  const s = useStore(); const nav = useNavigate(); const toast = useToast(); const pr = s.projects.find(p => p.id === project)
  const [cid, setCid] = useState(pr?.contactId || s.contacts.find(c => !c.archived)?.id || ''); const [pid, setPid] = useState(project); const [label, setLabel] = useState(''); const [items, setItems] = useState<QItem[]>([{ id: uid(), desc: '', qty: 1, unit: 'flat', price: 0 }]); const [pick, setPick] = useState('')
  const set = (id: string, fn: (i: QItem) => void) => setItems(o => o.map(i => { if (i.id !== id) return i; const n = { ...i }; fn(n); return n }))
  const create = () => { const id = 'i' + uid(); update(q => { const its = items.filter(i => i.desc.trim()); q.invoices.unshift({ id, number: nextNumber(q.settings.invoice.prefix, q.invoices, q.settings.invoice), contactId: cid, projectId: pid || undefined, label: label || its[0]?.desc || 'Invoice', items: its, issue: today(), due: addDays(today(), q.settings.invoice.terms), status: 'Draft' }); logActivity(q, 'invoice', id, 'Invoice created.') }); toast('Draft invoice created'); onClose(); nav(`/app/invoices/${id}`) }
  return (
    <Modal wide title="New invoice" onClose={onClose} footer={<><button className="btn btn-ghost" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!items.some(i => i.desc.trim() && i.price > 0)} onClick={create}>Create draft</button></>}>
      <div className="grid gap-3 sm:grid-cols-2"><Field label="Client"><select className="inp" value={cid} onChange={e => { setCid(e.target.value); setPid('') }}>{s.contacts.filter(c => !c.archived).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Project (optional)"><select className="inp" value={pid} onChange={e => setPid(e.target.value)}><option value="">None</option>{s.projects.filter(p => p.contactId === cid).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Invoice title" className="sm:col-span-2"><input className="inp" value={label} onChange={e => setLabel(e.target.value)} placeholder="e.g. Interim billing: record retrieval" /></Field></div>
      <div className="mb-2 mt-4 flex gap-2"><select aria-label="Add from price list" className="inp" value={pick} onChange={e => setPick(e.target.value)}><option value="">Add from price list…</option>{s.settings.catalog.filter(p => p.active).map(p => <option key={p.id} value={p.id}>{p.name} · {money2(p.price)}</option>)}</select><button className="btn btn-dark" disabled={!pick} onClick={() => { const p = s.settings.catalog.find(x => x.id === pick)!; setItems(o => [...o.filter(i => i.desc.trim() || i.price), { id: uid(), pkgId: p.id, desc: p.name, qty: 1, unit: p.unit, price: p.price }]); setPick('') }}>Add</button></div>
      <div className="space-y-2">{items.map(i => <div key={i.id} className="grid grid-cols-12 items-center gap-2"><input aria-label="Description" className="inp col-span-12 sm:col-span-6" placeholder="Description" value={i.desc} onChange={e => set(i.id, x => { x.desc = e.target.value })} /><input aria-label="Quantity" type="number" min={0} step="any" className="inp col-span-3 sm:col-span-2" value={i.qty} onChange={e => set(i.id, x => { x.qty = +e.target.value })} /><input aria-label="Price" type="number" min={0} step="any" className="inp col-span-5 sm:col-span-3" value={i.price} onChange={e => set(i.id, x => { x.price = +e.target.value })} /><button aria-label="Remove line" className="col-span-1 rounded p-1.5 hover:bg-mist" onClick={() => setItems(o => o.filter(z => z.id !== i.id))}><Trash2 size={15} /></button></div>)}</div>
      <button className="btn btn-ghost btn-sm mt-2" onClick={() => setItems(o => [...o, { id: uid(), desc: '', qty: 1, unit: 'flat', price: 0 }])}><Plus size={14} />Add line</button>
      <div className="mt-3 text-right font-semibold">Total {money2(items.reduce((a, i) => a + lineTotal(i), 0))}</div>
    </Modal>
  )
}
export function InvoiceDetail() {
  const { id } = useParams(); const s = useStore(); const nav = useNavigate(); const toast = useToast(); const i = s.invoices.find(x => x.id === id)
  const [c, setC] = useState<null | 'send' | 'paid' | 'del' | 'link'>(null); const [method, setMethod] = useState('Check'); const [date, setDate] = useState(today())
  if (!i) return <div className="card p-8 text-center"><p>Invoice not found.</p><Link to="/app/invoices" className="btn btn-dark mt-3">Back</Link></div>
  const cl = s.contacts.find(x => x.id === i.contactId); const cName = clientLabel(s, i.contactId); const p = s.projects.find(x => x.id === i.projectId); const st = invStatus(i)
  const mut = (fn: (x: Invoice) => void) => update(q => fn(q.invoices.find(z => z.id === i.id)!))
  return (
    <div>
      <PageHeader title={`Invoice ${i.number}`} sub={`${cName}${p ? ' · ' + p.name : ''}`} actions={<>
        {i.status === 'Draft' && <><button className="btn btn-primary" onClick={() => setC('send')}>Send invoice</button></>}
        {i.status === 'Sent' && <><button className="btn btn-ghost" onClick={() => setC('link')}><Link2 size={15} />Pay link</button><button className="btn btn-primary" onClick={() => setC('paid')}>Mark paid</button></>}
        <button className="btn btn-ghost" onClick={() => window.print()}><Printer size={15} />Print</button></>} />
      <div className="mb-3 flex items-center gap-2"><Badge tone={statusTone(st)}>{st}</Badge><span className="text-sm text-slate2">Issued {fmtDate(i.issue)} · due {fmtDate(i.due)}{i.paidDate ? ` · paid ${fmtDate(i.paidDate)} via ${i.method}` : ''}</span></div>
      <div className="grid gap-4 lg:grid-cols-3"><div className="card p-5 lg:col-span-2"><div className="mb-3 flex justify-between"><div><div className="font-serif text-xl font-semibold">{s.settings.business.name}</div><div className="text-xs text-slate2">{s.settings.business.address} · {s.settings.business.phone}</div></div><div className="text-right text-sm"><div className="font-semibold">Bill to</div>{cName}<div className="text-xs text-slate2">{cl?.email || ''}</div></div></div>
        <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm"><thead className="border-b border-line"><tr><th className="th">Description</th><th className="th text-right">Qty</th><th className="th text-right">Price</th><th className="th text-right">Amount</th></tr></thead><tbody className="divide-y divide-line">{i.items.map(x => <tr key={x.id}><td className="td">{x.desc}<div className="text-xs text-slate2">{unitLabel(x.unit)}</div></td><td className="td text-right">{x.qty}</td><td className="td text-right">{money2(x.price)}</td><td className="td text-right">{money2(lineTotal(x))}</td></tr>)}</tbody></table></div>
        <div className="mt-3 text-right font-serif text-xl font-semibold">Total {money2(invTotal(i))}</div><p className="mt-3 text-xs text-slate2">{s.settings.invoice.footer}</p>
        {i.status === 'Draft' && <button className="btn btn-ghost btn-sm mt-3" onClick={() => setC('del')}>Delete draft</button>}</div>
        <div className="card p-4"><h2 className="mb-2 font-serif text-lg font-semibold">Activity</h2><ActivityPanel entity="invoice" entityId={i.id} /></div></div>
      {c === 'send' && <Modal title="Send invoice" onClose={() => setC(null)} footer={<><button className="btn btn-ghost" onClick={() => setC(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { mut(x => { x.status = 'Sent' }); update(q => { logActivity(q, 'invoice', i.id, `Sent to ${cl?.email || cName} with a ${q.settings.payments.provider} pay link (${q.settings.payments.mode} mode).`); logActivity(q, 'contact', i.contactId, `Invoice ${i.number} sent.`, 'email') }); setC('link'); toast('Invoice sent (demo)') }}>Send invoice</button></>}><p className="text-sm text-slate2">Sends {i.number} for {money2(invTotal(i))} to {cl?.email || cName}, with a {s.settings.payments.provider} pay link in {s.settings.payments.mode} mode. (No email is actually sent in the demo.)</p></Modal>}
      {c === 'link' && <CopyLink title="Pay link" url={clientUrl(`/pay/${i.id}`)} onClose={() => setC(null)} body="The client opens this link to pay by card or bank transfer. No login needed." />}
      {c === 'paid' && <Modal title="Mark as paid" onClose={() => setC(null)} footer={<><button className="btn btn-ghost" onClick={() => setC(null)}>Cancel</button><button className="btn btn-primary" onClick={() => { mut(x => { x.status = 'Paid'; x.paidDate = date; x.method = method }); update(q => { logActivity(q, 'invoice', i.id, `Marked paid: ${method}, ${fmtDate(date)}.`); const pr = q.projects.find(z => z.id === i.projectId); if (pr && /retainer/i.test(i.label)) pr.onboarding.retainer = true }); setC(null); toast('Invoice marked paid') }}>Confirm payment received</button></>}><div className="space-y-3"><p className="text-sm text-slate2">Record {money2(invTotal(i))} received for {i.number}.</p><Field label="Method"><select className="inp" value={method} onChange={e => setMethod(e.target.value)}>{['Check', 'ACH', 'Zelle', 'Card (Stripe)', 'Card (Square)', 'Cash'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Date received"><input type="date" className="inp" value={date} onChange={e => setDate(e.target.value)} /></Field></div></Modal>}
      {c === 'del' && <Confirm title="Delete draft invoice?" body="The draft is removed." confirmLabel="Delete draft" onClose={() => setC(null)} onConfirm={() => { update(q => { q.invoices = q.invoices.filter(z => z.id !== i.id) }); nav('/app/invoices') }} />}
    </div>
  )
}
