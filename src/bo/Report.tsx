import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Download, Printer } from 'lucide-react'
import { useStore } from '../lib/store'
import { buildReport, reportHtml } from '../lib/report'
import { Pedigree, PersonDetail } from '../components/Pedigree'
import type { Person } from '../lib/types'
import { clientLabel } from '../lib/calc'
import { Badge } from '../components/ui'
import { download, fmtDate, fmtShort } from '../lib/util'

export default function ReportViewer() {
  const { id } = useParams(); const s = useStore()
  const p = s.projects.find(x => x.id === id)
  const [sel, setSel] = useState<Person | null>(null)
  if (!p) return <div className="card p-8 text-center"><p>Project not found.</p><Link to="/app/projects" className="btn btn-dark mt-3">Back to projects</Link></div>
  const cName = clientLabel(s, p.contactId)
  const intake = s.intakes.find(x => x.id === p.intakeId)
  const r = buildReport(s, p)
  const print = () => window.print()
  const save = () => download(`${p.code}-research-report.html`, reportHtml(s, p, intake), 'text/html')
  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><Link to={`/app/projects/${p.id}?tab=Deliverables`} className="text-sm font-semibold text-brand-dk underline">← Back to project</Link>
          <h1 className="font-serif text-2xl font-semibold">Research report preview</h1>
          <p className="text-sm text-slate2">{cName} · {p.code} · {p.status === 'Completed' ? 'Completed sample' : 'Assembled from the project record'}</p></div>
        <div className="flex flex-wrap gap-2"><button className="btn btn-ghost" onClick={save}><Download size={15} />Download</button><button className="btn btn-primary" onClick={print}><Printer size={15} />Print</button></div>
      </div>
      <article className="report-sheet mx-auto max-w-3xl space-y-8 rounded-sm border border-line bg-white p-6 shadow-sm sm:p-10">
        <header className="border-b border-line pb-6 text-center">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-dk">Sister Family History</div>
          <h1 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">{r.title}</h1>
          <p className="mt-1 text-slate2">{r.subtitle}</p>
          <p className="mt-4 text-sm">Prepared for <b>{r.preparedFor}</b><br />Prepared by {r.preparedBy}<br />{r.date}</p>
          <p className="mt-3 text-xs text-slate2">{r.confidential}</p>
        </header>
        <section>
          <h2 className="font-serif text-2xl font-semibold">Summary</h2>
          {r.summary.map((x, i) => <p key={i} className="mt-3 text-sm leading-relaxed">{x}</p>)}
        </section>
        {intake && <section>
          <h2 className="mb-3 font-serif text-2xl font-semibold">Pedigree</h2>
          <Pedigree intake={intake} onSelect={setSel} />
        </section>}
        <section>
          <h2 className="font-serif text-2xl font-semibold">Findings</h2>
          {r.findings.map(f => (
            <div key={f.heading} className="mt-5">
              <h3 className="font-serif text-lg font-semibold">{f.heading}</h3>
              <p className="mt-2 text-sm leading-relaxed">{f.body}</p>
              {f.citation && <p className="mt-2 text-xs italic text-slate2">{f.citation}</p>}
            </div>
          ))}
        </section>
        <section>
          <h2 className="font-serif text-2xl font-semibold">Research log</h2>
          <p className="mt-1 text-sm text-slate2">Every search, including those that found nothing, is recorded here.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-wide text-slate2"><tr><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Person</th><th className="py-2 pr-3">Search</th><th className="py-2 pr-3">Result</th></tr></thead>
              <tbody className="divide-y divide-line">{p.log.map(l => <tr key={l.id}><td className="py-2 pr-3 whitespace-nowrap">{fmtShort(l.date)}</td><td className="py-2 pr-3">{l.person}</td><td className="py-2 pr-3">{l.search}<div className="text-xs italic text-slate2">{l.citation}</div></td><td className="py-2"><Badge>{l.result}</Badge></td></tr>)}</tbody>
            </table>
          </div>
        </section>
        <section>
          <h2 className="font-serif text-2xl font-semibold">Next steps</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">{r.next.map(x => <li key={x}>{x}</li>)}</ul>
        </section>
        <footer className="border-t border-line pt-4 text-center text-xs text-slate2">© {new Date().getFullYear()} Sister Family History · Demo report · {fmtDate()}</footer>
      </article>
      {sel && <PersonDetail person={sel} onClose={() => setSel(null)} />}
    </div>
  )
}

export function ReportCard({ projectId }: { projectId: string }) {
  const s = useStore(); const p = s.projects.find(x => x.id === projectId); if (!p) return null
  const r = buildReport(s, p)
  return (
    <Link to={`/app/reports/${p.id}`} className="block rounded-xl border border-line bg-white p-0 shadow-sm transition hover:border-brand hover:shadow-md">
      <div className="h-2 rounded-t-xl bg-brand" />
      <div className="p-5">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-dk">Research report</div>
        <div className="mt-2 font-serif text-xl font-semibold leading-snug">{r.title}</div>
        <p className="mt-1 text-sm text-slate2">{r.subtitle}</p>
        <p className="mt-3 text-xs text-slate2">Prepared for {r.preparedFor} · {r.date} · {p.log.length} searches logged</p>
        <div className="mt-4 text-sm font-semibold text-brand-dk">Open full report →</div>
      </div>
    </Link>
  )
}
