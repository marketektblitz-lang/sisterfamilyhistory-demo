import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Person } from '../lib/types'
import { SAMPLE_FAMILY } from '../lib/demo'
import { FamilyTimeline, GenerationList, Pedigree, PersonDetail } from '../components/Pedigree'

export default function FamilyStory() {
  const [sel, setSel] = useState<Person | null>(null)
  const [view, setView] = useState<'chart' | 'list'>('chart')
  const onSelect = (p: Person) => setSel(p)
  return (
    <section className="bg-mist">
      <div className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-serif text-3xl font-semibold">A sample family story</h2>
        <p className="mt-2 max-w-2xl text-slate2">This five-generation tree is a fictional demonstration, built the way a finished project looks in the back office. Tap any person for a detail card, or scroll the timeline of life events. When your own questionnaire is filled in, your project tree is built the same way.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={`btn btn-sm ${view === 'chart' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('chart')}>Pedigree chart</button>
          <button className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('list')}>By generation</button>
        </div>
        <div className="mt-5">{view === 'chart' ? <Pedigree intake={SAMPLE_FAMILY} onSelect={onSelect} max={4} /> : <GenerationList intake={SAMPLE_FAMILY} onSelect={onSelect} />}</div>
        <div className="mt-6"><FamilyTimeline intake={SAMPLE_FAMILY} onSelect={onSelect} /></div>
        <p className="mt-5 text-sm text-slate2">Ready to start your own? <Link className="font-semibold text-brand-dk underline" to="/intake/new">Fill in the questionnaire</Link> or <Link className="font-semibold text-brand-dk underline" to="/book">book a consultation</Link>.</p>
      </div>
      {sel && <PersonDetail person={sel} onClose={() => setSel(null)} />}
    </section>
  )
}

export function FaqList() {
  return (
    <div className="space-y-3">
      {[
        ['How does a project start?', 'We begin with a conversation or a written quote. You share what you already know—even a name and a rough date is enough—and we agree on one clear research question, a budget of hours, and what you will receive when the work is done.'],
        ['What if I only know a name?', 'That is a common starting point. Fill in the family history questionnaire with whatever you have, even guesses and family stories, and upload any photos or papers. Approximate dates such as “abt 1890” are welcome. Every field is optional.'],
        ['How are fees set?', 'Well-defined work, such as a documented family tree, has a flat fee. Open-ended research is billed by the hour against a retainer paid up front. You approve the hours, and I tell you before we reach them. Sample prices are listed on the Services page; every project begins with a conversation.'],
        ['How long does research take?', 'A short starter project is often four to eight weeks. Larger trees and record-retrieval work depend on the archives involved. Your quote will include a timeline, and you will hear from me at agreed checkpoints.'],
        ['What will I receive?', 'A typical research project includes a written report with citations, a pedigree chart, family group sheets, a timeline, an annotated research log, and copies of the records found. DNA and mediation work includes a written plan for next conversations. Files are shared on your private client page.'],
        ['Is my information kept private?', 'Yes. Your family information is used only to carry out the research you request. It is never sold or shared. Sensitive discoveries are handled with care and only discussed with the people you agree to include.'],
        ['Do you work with DNA results?', 'Yes. A DNA discovery consultation looks at the matches with you, separates what is certain from what is likely, and plans whether and how to contact relatives. Research can then follow the paper trail those matches suggest.'],
        ['Can I fill in the questionnaire before we talk?', 'Yes. The family history questionnaire is available any time, and your answers save automatically on your device. You can also book a consultation first and complete the form afterward.'],
      ].map(([q, a]) => (
        <details key={q} className="group rounded-xl border border-line bg-white p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold [&::-webkit-details-marker]:hidden">{q}<span className="shrink-0 text-slate2 group-open:rotate-180">▾</span></summary>
          <p className="mt-2 text-sm text-slate2">{a}</p>
        </details>
      ))}
    </div>
  )
}
