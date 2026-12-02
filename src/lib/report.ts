import type { Intake, Project, State } from './types'
import { personFull } from './genea'
import { fmtDate } from './util'
import { clientLabel } from './calc'

export type ReportSection = { heading: string; body: string[] }
export type BuiltReport = {
  projectId: string
  title: string
  subtitle: string
  preparedFor: string
  preparedBy: string
  date: string
  confidential: string
  summary: string[]
  findings: { heading: string; body: string; citation: string }[]
  next: string[]
}

export function buildReport(s: State, p: Project): BuiltReport {
  const c = s.contacts.find(x => x.id === p.contactId)
  const preparedBy = `${s.settings.business.owner}, ${s.settings.business.name}`
  const date = p.status === 'Completed' && p.due ? fmtDate(p.due) : fmtDate()
  if (p.id === 'p4') return callowayReport(p, c?.archived ? clientLabel(s, p.contactId) : (c?.name || 'Owen Calloway'), preparedBy, date)
  const q = p.objectives[0]?.text || p.summary
  const findings = p.log.filter(l => l.result === 'Positive').map(l => ({
    heading: l.person || 'Finding',
    body: l.search + (l.next ? ` Next: ${l.next}` : ''),
    citation: l.citation,
  }))
  if (findings.length === 0) findings.push({ heading: 'Work in progress', body: p.summary || 'Findings will appear here as research is logged.', citation: '' })
  return {
    projectId: p.id, title: p.name, subtitle: 'Genealogical research report', preparedFor: clientLabel(s, p.contactId), preparedBy, date,
    confidential: 'This report is prepared for the client named above and is confidential. It is a sample assembled from the project record in this demo.',
    summary: [
      `Research question: ${q}`,
      p.summary,
      `${p.log.length} searches have been logged (${p.log.filter(l => l.result === 'Positive').length} positive, ${p.log.filter(l => l.result === 'Negative').length} negative, ${p.log.filter(l => l.result === 'Inconclusive').length} inconclusive), totaling ${p.log.reduce((a, l) => a + l.hours, 0)} hours.`,
    ].filter(Boolean),
    findings,
    next: p.log.map(l => l.next).filter(Boolean).slice(-3).length ? p.log.map(l => l.next).filter(Boolean).slice(-3) : ['Continue from the last research log entry.', 'Review the findings with the client and agree any further hours.'],
  }
}

function callowayReport(p: Project, client: string, preparedBy: string, date: string): BuiltReport {
  return {
    projectId: p.id,
    title: 'The parents of Henry Whitcomb',
    subtitle: 'A starter research report for the Calloway family',
    preparedFor: client,
    preparedBy,
    date,
    confidential: 'Prepared for Owen Calloway. Confidential. This is a completed sample report in the Sister Family History demo; the people and findings are fictional.',
    summary: [
      'The agreed research question was: Who were the parents of Henry Whitcomb, born about 1880 in Lancaster County, Pennsylvania?',
      'The work identifies Henry’s parents as Samuel Whitcomb and Ellen (Hart) Whitcomb of Manheim Township, Lancaster County. The identification rests on a baptismal entry, the 1900 U.S. census, and Samuel’s 1894 will, which name the same family group.',
      'Ten hours were authorized and used. Every search is recorded in the research log attached to this report, including the repositories and citations.',
    ],
    findings: [
      {
        heading: 'Henry Whitcomb was born 14 March 1880 in Manheim Township',
        body: 'The baptismal register of St. John’s Lutheran Church, Manheim, records the baptism of Henry, son of Samuel and Ellen Whitcomb, born 14 March 1880 and baptized later that spring. This is the first record that supplies a full date of birth and both parents’ given names. It is consistent with Henry’s age and birthplace as later reported in the census.',
        citation: 'St. John’s Lutheran Church (Manheim, Pennsylvania), baptismal register, entry for Henry Whitcomb, born 14 March 1880; church archives, Manheim.',
      },
      {
        heading: 'The 1900 census places Henry in Ellen Whitcomb’s household',
        body: 'On 4 June 1900 the census enumerator listed Ellen Whitcomb, widow, as head of household in Manheim Township, with son Henry, age 20, born March 1880 in Pennsylvania, both parents born in Pennsylvania. Ellen reported six children, five then living. The household composition matches the children named in Samuel’s will, below.',
        citation: '1900 U.S. census, Lancaster County, Pennsylvania, population schedule, Manheim Township, enumeration district 74, sheet 4A, dwelling 71, family 74, Ellen Whitcomb household; accessed via FamilySearch.',
      },
      {
        heading: 'Samuel Whitcomb’s 1894 will names his wife Ellen and son Henry',
        body: 'Samuel Whitcomb of Manheim Township wrote his will on 11 September 1894; it was proved 2 November 1894. He named his wife Ellen as executrix and left her a life interest in the home farm, with remainder to “my children, including my son Henry.” The will also names daughters Mary and Anna, matching the 1900 household. No other Henry Whitcomb of this age was found in the Lancaster County will index for the period.',
        citation: 'Lancaster County, Pennsylvania, Will Book 22: 91, will of Samuel Whitcomb, written 11 September 1894, proved 2 November 1894; Lancaster County Archives, Lancaster.',
      },
    ],
    next: [
      'If desired, a follow-on phase can take the line one generation further: the parents of Samuel Whitcomb (died 1894) and of Ellen Hart.',
      'A copy of Henry’s later marriage record, once the spouse’s name is confirmed, would tie this identification to the next generation of the Calloway family.',
      'No evidence was found in this phase to support a different set of parents. If a family Bible or photograph caption later surfaces, it should be compared with these three records.',
    ],
  }
}

export function reportHtml(s: State, p: Project, intake?: Intake): string {
  const r = buildReport(s, p)
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const people = intake?.persons.filter(x => x.given || x.surname).map(x => `${personFull(x)}${x.birthDate ? `, b. ${x.birthDate}` : ''}`).slice(0, 20) || []
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(r.title)}</title>
  <style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:0 24px;color:#24190f;line-height:1.5}
  h1,h2,h3{font-weight:600}h1{font-size:28px;margin-bottom:0}h2{margin-top:28px;border-bottom:1px solid #ebe4dc;padding-bottom:6px}
  .kicker{color:#c25e00;text-transform:uppercase;letter-spacing:.06em;font-size:12px;font-family:sans-serif}
  .meta{color:#5f5750;font-size:14px}.cite{font-size:13px;color:#5f5750;font-style:italic;margin:6px 0 0}
  .log{font-size:13px;border-collapse:collapse;width:100%} .log td,.log th{border-top:1px solid #ebe4dc;padding:6px 8px;text-align:left;vertical-align:top}</style></head><body>
  <p class="kicker">Sister Family History</p>
  <h1>${esc(r.title)}</h1>
  <p>${esc(r.subtitle)}</p>
  <p class="meta">Prepared for ${esc(r.preparedFor)} · Prepared by ${esc(r.preparedBy)} · ${esc(r.date)}</p>
  <p class="meta">${esc(r.confidential)}</p>
  <h2>Summary</h2>${r.summary.map(x => `<p>${esc(x)}</p>`).join('')}
  ${people.length ? `<h2>People in this project</h2><ul>${people.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
  <h2>Findings</h2>${r.findings.map(f => `<h3>${esc(f.heading)}</h3><p>${esc(f.body)}</p>${f.citation ? `<p class="cite">${esc(f.citation)}</p>` : ''}`).join('')}
  <h2>Research log</h2>
  <table class="log"><thead><tr><th>Date</th><th>Person</th><th>Search</th><th>Result</th><th>Citation</th></tr></thead><tbody>
  ${p.log.map(l => `<tr><td>${esc(fmtDate(l.date))}</td><td>${esc(l.person)}</td><td>${esc(l.search)}</td><td>${esc(l.result)}</td><td>${esc(l.citation)}</td></tr>`).join('')}
  </tbody></table>
  <h2>Next steps</h2><ul>${r.next.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <p class="meta">© Sister Family History · Demo report</p>
  </body></html>`
}
