import type { Deliverable, Intake, Project, State } from './types'
import { bySlot, familyGroupSheet, gedcom, lifeSpan, personEvents, personFull, personName, shortSlot } from './genea'
import { download, fmtDate } from './util'
import { hoursUsed } from './calc'

export function pedigreeText(i: Intake): string {
  const lines = ['PEDIGREE CHART (numbered ancestors)', '']
  for (let n = 1; n <= 15; n++) { const p = bySlot(i, n); if (p && personName(p)) lines.push(`${String(n).padStart(2)}. ${personFull(p)} ${lifeSpan(p)}${p.birthPlace ? ' · b. ' + p.birthPlace : ''}  [${shortSlot(n)}]`) }
  return lines.join('\n')
}
export function timelineText(i: Intake): string {
  const out = ['TIMELINE', '']
  i.persons.filter(p => personName(p)).slice(0, 8).forEach(p => { out.push(`== ${personFull(p)} ==`); personEvents(p).forEach(e => out.push(`  ${e.when || (e.year ?? '')}  ${e.text}`)); out.push('') })
  return out.join('\n')
}
export function reportText(s: State, p: Project): string {
  const c = s.contacts.find(x => x.id === p.contactId); const i = s.intakes.find(x => x.id === p.intakeId)
  const L = [`RESEARCH REPORT: ${p.name}`, `Prepared for: ${c?.name}`, `Prepared by: ${s.settings.business.owner}, ${s.settings.business.name}`, `Date: ${fmtDate(new Date().toISOString().slice(0, 10))}`, '',
    'RESEARCH GOAL AND SCOPE', p.summary, `Hours authorized: ${p.hoursAuthorized}   Hours used: ${hoursUsed(p).toFixed(1)}`, '', 'RESEARCH QUESTIONS', ...p.objectives.map(o => `- ${o.text} [${o.status}]`), '',
    'SUMMARY OF PRIOR RESEARCH', String(i?.answers['prior.found'] || 'See intake answers.'), '', 'FINDINGS (from the research log)']
  p.log.forEach((l, n) => L.push(`${n + 1}. ${fmtDate(l.date)}: ${l.person}: ${l.search} (${l.result}). Source: ${l.citation}`))
  L.push('', 'CONCLUSIONS AND RECOMMENDATIONS', ...p.log.filter(l => l.next).map(l => `- ${l.next}`), '', 'Searches that found nothing are recorded above so they are not repeated.')
  return L.join('\n')
}
export function makeDeliverable(s: State, p: Project, d: Deliverable) {
  const i = s.intakes.find(x => x.id === p.intakeId); const slug = d.title.replace(/[^a-z0-9]+/gi, '_')
  if (d.type === 'GEDCOM file' && i) return download(`${slug}.ged`, gedcom(i, p.name))
  if (d.type === 'Pedigree chart' && i) return download(`${slug}.txt`, pedigreeText(i))
  if (d.type === 'Timeline' && i) return download(`${slug}.txt`, timelineText(i))
  if (d.type === 'Family group sheets' && i) return download(`${slug}.txt`, [2, 4, 6].map(n => familyGroupSheet(i, n)).join('\n\n----------------\n\n'))
  if (d.type === 'Research log') return download(`${slug}.csv`, ['Date,Person,Repository,Search,Citation,Result,Hours,Next step', ...p.log.map(l => [l.date, l.person, l.repository, l.search, l.citation, l.result, l.hours, l.next].map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n'), 'text/csv')
  return download(`${slug}.txt`, reportText(s, p))
}
