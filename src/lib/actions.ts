import type { Consultation, DelType, Intake, LineSlug, Project, State } from './types'
import { emptyPerson, RESEARCH_STAGES } from './types'
import { logActivity, nextNumber, quoteDeposit, quoteTotal, subtotal } from './calc'
import { addDays, today, uid } from './util'
import { personName } from './genea'

export function ensureIntake(s: State, contactId: string, projectId?: string): Intake {
  let i = s.intakes.find(x => x.contactId === contactId && (!projectId || x.projectId === projectId || !x.projectId))
  if (!i) {
    const c = s.contacts.find(x => x.id === contactId)
    i = { id: 'in' + uid(), contactId, projectId, status: 'Not started', step: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), answers: { 'client.name': c?.name || '', 'client.email': c?.email || '', 'client.phone': c?.phone || '', 'client.city': c?.city || '' }, persons: [emptyPerson({ slot: 1, role: 'subject', relation: 'Subject' })] }
    s.intakes.push(i)
  } else if (projectId && !i.projectId) i.projectId = projectId
  return i
}
export function addInquiry(s: State, o: { name: string; email: string; phone?: string; city?: string; message: string; topic: string; source: string; line?: LineSlug }) {
  let c = s.contacts.find(x => o.email && x.email.toLowerCase() === o.email.toLowerCase())
  if (!c) { c = { id: 'c' + uid(), name: o.name || 'New inquiry', email: o.email, phone: o.phone || '', city: o.city || '', relation: '', source: o.source, notes: '', createdAt: today() }; s.contacts.push(c) }
  const line = o.line || (/mediat|dna|surprise/i.test(o.topic) ? 'mediation' : /tree|ancestry|familysearch/i.test(o.topic) ? 'tree' : 'research')
  const l = { id: 'l' + uid(), contactId: c.id, title: `${o.topic} inquiry`, line, value: 0, stage: 'New inquiry' as const, source: o.source, notes: o.message, createdAt: today() }
  s.leads.unshift(l)
  const i = ensureIntake(s, c.id)
  logActivity(s, 'contact', c.id, `${o.source}: “${o.message.slice(0, 120)}${o.message.length > 120 ? '…' : ''}”`, 'email', 'Website')
  logActivity(s, 'lead', l.id, `New inquiry from ${c.name} (${o.topic}).`, 'system', 'Website')
  return { contactId: c.id, leadId: l.id, intakeId: i.id }
}
export function submitIntake(s: State, id: string, by: string) {
  const i = s.intakes.find(x => x.id === id); if (!i) return
  const a = i.answers
  if (!i.contactId) {
    const name = a['client.name'] || 'Questionnaire client'
    const r = addInquiry(s, { name, email: a['client.email'] || '', phone: a['client.phone'], city: a['client.city'], message: a['goal.question'] || 'Family history questionnaire submitted.', topic: 'Family history questionnaire', source: 'Website questionnaire' })
    const dup = s.intakes.find(x => x.id === r.intakeId); if (dup && dup.id !== i.id) s.intakes = s.intakes.filter(x => x.id !== dup.id)
    i.contactId = r.contactId; s.files.filter(f => f.intakeId === i.id).forEach(f => { f.contactId = r.contactId })
  }
  const c = s.contacts.find(x => x.id === i.contactId)
  if (c) { if (!c.phone && a['client.phone']) c.phone = a['client.phone']; if (!c.city && a['client.city']) c.city = a['client.city']; if (!c.relation && a['client.relation']) c.relation = a['client.relation'] }
  i.status = 'Submitted'; i.submittedAt = new Date().toISOString(); i.updatedAt = i.submittedAt
  const ppl = i.persons.filter(p => personName(p)).length, nf = s.files.filter(f => f.intakeId === i.id).length
  const text = `Family history questionnaire submitted: ${ppl} people, ${nf} file${nf === 1 ? '' : 's'}${a['goal.question'] ? `. Question: “${String(a['goal.question']).slice(0, 100)}”` : ''}.`
  logActivity(s, 'intake', i.id, text, 'system', by)
  if (i.contactId) logActivity(s, 'contact', i.contactId, text, 'system', by)
  if (i.projectId) { logActivity(s, 'project', i.projectId, text, 'system', by); const p = s.projects.find(x => x.id === i.projectId); if (p) p.onboarding.intake = true }
}
const DEL_MAP: [RegExp, DelType][] = [[/report/i, 'Research report'], [/pedigree/i, 'Pedigree chart'], [/group/i, 'Family group sheets'], [/timeline/i, 'Timeline'], [/log/i, 'Research log'], [/copies|record/i, 'Document copies'], [/gedcom/i, 'GEDCOM file'], [/book/i, 'Family book']]
const delType = (t: string): DelType => DEL_MAP.find(([r]) => r.test(t))?.[1] || 'Other'
export function convertQuote(s: State, quoteId: string): { projectId: string; invoiceId: string } | undefined {
  const q = s.quotes.find(x => x.id === quoteId); if (!q || q.projectId) return q && q.projectId ? { projectId: q.projectId, invoiceId: q.invoiceId! } : undefined
  const c = s.contacts.find(x => x.id === q.contactId)!
  const pid = 'p' + uid(); const intake = ensureIntake(s, c.id, pid)
  const objText = intake.answers['goal.question'] || q.scope
  const p: Project = {
    id: pid, code: `${c.name.split(' ').slice(-1)[0].slice(0, 4).toUpperCase()}-${s.projects.length + 1}`, name: q.title, contactId: c.id, intakeId: intake.id, quoteId: q.id,
    line: s.leads.find(l => l.id === q.leadId)?.line || 'research', status: 'Active', stage: 'Intake & agreement', budget: quoteTotal(q), hoursAuthorized: q.hoursAuthorized, start: today(), due: addDays(today(), 60), summary: q.scope,
    onboarding: { agreement: true, retainer: false, intake: intake.status === 'Submitted', plan: false },
    objectives: [{ id: uid(), text: objText, status: 'Open' }],
    log: [], deliverables: q.deliverables.map((t, n) => ({ id: uid(), title: t, type: delType(t), status: 'Not started' as const, due: addDays(today(), 45 + n) })),
    tasks: [{ id: uid(), title: 'Confirm retainer received', due: addDays(today(), 3), done: false }, { id: uid(), title: 'Review intake answers and uploaded documents', due: addDays(today(), 5), done: false }, { id: uid(), title: 'Write research plan and send to client', due: addDays(today(), 10), done: false }], portal: true,
  }
  s.projects.unshift(p); intake.projectId = p.id
  const dep = quoteDeposit(q)
  const inv = { id: 'i' + uid(), number: nextNumber(s.settings.invoice.prefix, s.invoices), contactId: c.id, projectId: pid, quoteId: q.id, label: `Retainer / deposit (${q.depositPct}%) · ${q.title}`, items: [{ id: uid(), desc: `Retainer / deposit (${q.depositPct}% of ${q.title})`, qty: 1, unit: 'flat' as const, price: dep }], issue: today(), due: addDays(today(), s.settings.invoice.terms), status: 'Sent' as const }
  s.invoices.unshift(inv); q.projectId = pid; q.invoiceId = inv.id
  const l = s.leads.find(x => x.id === q.leadId); if (l) { l.stage = 'Accepted'; l.value = quoteTotal(q) }
  logActivity(s, 'project', pid, `Project created from quote ${q.number}. Retainer invoice ${inv.number} sent.`)
  logActivity(s, 'contact', c.id, `Quote ${q.number} converted to project ${p.code}; retainer invoice ${inv.number} sent.`)
  logActivity(s, 'quote', q.id, `Converted to project ${p.code} and invoice ${inv.number}.`)
  void subtotal; void RESEARCH_STAGES
  return { projectId: pid, invoiceId: inv.id }
}

export function bookConsultation(s: State, o: { name: string; email: string; phone?: string; notes?: string; type: string; date: string; time: string; duration: number; line?: LineSlug }) {
  const taken = s.consultations.some(x => x.status === 'Scheduled' && x.date === o.date && x.time === o.time)
  if (taken) return { error: 'That time is already booked. Please choose another slot.' }
  let c = s.contacts.find(x => o.email && x.email.toLowerCase() === o.email.toLowerCase())
  if (!c) { c = { id: 'c' + uid(), name: o.name || 'Consultation', email: o.email, phone: o.phone || '', city: '', relation: '', source: 'Website booking', notes: '', createdAt: today() }; s.contacts.push(c) }
  else if (o.phone && !c.phone) c.phone = o.phone
  const lead = { id: 'l' + uid(), contactId: c.id, title: o.type, line: o.line || 'research', value: 0, stage: 'Consultation booked' as const, source: 'Website booking', notes: o.notes || '', createdAt: today() }
  s.leads.unshift(lead)
  const ap: Consultation = { id: 'k' + uid(), contactId: c.id, leadId: lead.id, type: o.type, date: o.date, time: o.time, duration: o.duration, notes: o.notes || '', status: 'Scheduled', createdAt: today() }
  s.consultations.push(ap)
  logActivity(s, 'contact', c.id, `Consultation booked: ${o.type} on ${o.date} at ${o.time} (Pacific Time).`, 'system', 'Website')
  logActivity(s, 'lead', lead.id, `Consultation booked from the website.`, 'system', 'Website')
  return { consultationId: ap.id, leadId: lead.id, contactId: c.id }
}
