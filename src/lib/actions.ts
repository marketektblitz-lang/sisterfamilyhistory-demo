import type { Consultation, DelType, Intake, LineSlug, Project, State } from './types'
import { emptyPerson, RESEARCH_STAGES } from './types'
import { logActivity, nextNumber, nextProjectCode, quoteDeposit, quoteTotal, subtotal } from './calc'
import { addDays, today, uid } from './util'
export const OPEN_INTAKE_KEY = 'sfh-open-intake'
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
  let c = s.contacts.find(x => o.email && !x.archived && x.email.toLowerCase() === o.email.toLowerCase())
  if (!c) { c = { id: 'c' + uid(), name: (o.name || '').trim() || 'New inquiry', email: o.email, phone: o.phone || '', city: o.city || '', relation: '', source: o.source, notes: '', createdAt: today() }; s.contacts.push(c) }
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
  i.status = 'Submitted'; i.submittedAt = new Date().toISOString(); i.updatedAt = i.submittedAt; i.draftAdd = undefined; rememberOpenIntake(i.id, 'Submitted')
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
  const c = s.contacts.find(x => x.id === q.contactId); if (!c) return undefined
  const pid = 'p' + uid(); const intake = ensureIntake(s, c.id, pid)
  const objText = intake.answers['goal.question'] || q.scope
  const p: Project = {
    id: pid, code: nextProjectCode(s, c.name || q.title), name: q.title, contactId: c.id, intakeId: intake.id, quoteId: q.id,
    line: s.leads.find(l => l.id === q.leadId)?.line || 'research', status: 'Active', stage: 'Intake & agreement', budget: quoteTotal(q), hoursAuthorized: q.hoursAuthorized, start: today(), due: addDays(today(), 60), summary: q.scope,
    onboarding: { agreement: true, retainer: false, intake: intake.status === 'Submitted', plan: false },
    objectives: [{ id: uid(), text: objText, status: 'Open' }],
    log: [], deliverables: q.deliverables.map((t, n) => ({ id: uid(), title: t, type: delType(t), status: 'Not started' as const, due: addDays(today(), 45 + n) })),
    tasks: [{ id: uid(), title: 'Confirm retainer received', due: addDays(today(), 3), done: false }, { id: uid(), title: 'Review intake answers and uploaded documents', due: addDays(today(), 5), done: false }, { id: uid(), title: 'Write research plan and send to client', due: addDays(today(), 10), done: false }], portal: true,
  }
  s.projects.unshift(p); intake.projectId = p.id
  const dep = quoteDeposit(q)
  const inv = { id: 'i' + uid(), number: nextNumber(s.settings.invoice.prefix, s.invoices, s.settings.invoice), contactId: c.id, projectId: pid, quoteId: q.id, label: `Retainer / deposit (${q.depositPct}%) · ${q.title}`, items: [{ id: uid(), desc: `Retainer / deposit (${q.depositPct}% of ${q.title})`, qty: 1, unit: 'flat' as const, price: dep }], issue: today(), due: addDays(today(), s.settings.invoice.terms), status: 'Sent' as const }
  s.invoices.unshift(inv); q.projectId = pid; q.invoiceId = inv.id
  const l = s.leads.find(x => x.id === q.leadId); if (l) { l.stage = 'Accepted'; l.value = quoteTotal(q) }
  logActivity(s, 'project', pid, `Project created from quote ${q.number}. Retainer invoice ${inv.number} sent.`)
  logActivity(s, 'contact', c.id, `Quote ${q.number} converted to project ${p.code}; retainer invoice ${inv.number} sent.`)
  logActivity(s, 'quote', q.id, `Converted to project ${p.code} and invoice ${inv.number}.`)
  void subtotal; void RESEARCH_STAGES
  return { projectId: pid, invoiceId: inv.id }
}

export function bookConsultation(s: State, o: { name: string; email: string; phone?: string; notes?: string; type: string; date: string; time: string; duration: number; line?: LineSlug; contactId?: string; createLead?: boolean }) {
  const name = (o.name || '').trim()
  if (!o.date) return { error: 'Please choose a date.' }
  if (!o.time) return { error: 'Please choose a time.' }
  if (!o.contactId && !name) return { error: 'Please enter your name.' }
  const taken = s.consultations.some(x => x.status === 'Scheduled' && x.date === o.date && x.time === o.time)
  if (taken) return { error: 'That time is already booked. Please choose another slot.' }
  let c = o.contactId ? s.contacts.find(x => x.id === o.contactId && !x.archived) : s.contacts.find(x => o.email && !x.archived && x.email.toLowerCase() === o.email.toLowerCase())
  if (!c && o.contactId) return { error: 'Choose a client.' }
  if (!c) { c = { id: 'c' + uid(), name, email: o.email, phone: o.phone || '', city: '', relation: '', source: 'Website booking', notes: '', createdAt: today() }; s.contacts.push(c) }
  else if (o.phone && !c.phone) c.phone = o.phone
  const makeLead = o.createLead ?? !o.contactId
  let leadId: string | undefined
  if (makeLead) {
    const lead = { id: 'l' + uid(), contactId: c.id, title: o.type, line: o.line || 'research', value: 0, stage: 'Consultation booked' as const, source: o.contactId ? 'Back office' : 'Website booking', notes: o.notes || '', createdAt: today() }
    s.leads.unshift(lead); leadId = lead.id
    logActivity(s, 'lead', lead.id, `Consultation booked.`, 'system', o.contactId ? s.settings.userName : 'Website')
  }
  const ap: Consultation = { id: 'k' + uid(), contactId: c.id, leadId, type: o.type, date: o.date, time: o.time, duration: o.duration, notes: o.notes || '', status: 'Scheduled', createdAt: today() }
  s.consultations.push(ap)
  logActivity(s, 'contact', c.id, `Consultation booked: ${o.type} on ${o.date} at ${o.time} (Pacific Time).`, 'system', o.contactId ? s.settings.userName : 'Website')
  return { consultationId: ap.id, leadId, contactId: c.id }
}

export function resumeOrCreateIntake(s: State): string {
  try {
    const saved = localStorage.getItem(OPEN_INTAKE_KEY)
    const ex = saved ? s.intakes.find(i => i.id === saved && i.status !== 'Submitted') : undefined
    if (ex) return ex.id
  } catch { /* ignore */ }
  const nid = 'in' + uid()
  s.intakes.push({ id: nid, contactId: '', status: 'Not started', step: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), answers: {}, persons: [emptyPerson({ slot: 1, role: 'subject', relation: 'Subject' })] })
  try { localStorage.setItem(OPEN_INTAKE_KEY, nid) } catch { /* ignore */ }
  return nid
}
export function rememberOpenIntake(id: string, status: string) {
  try {
    if (status === 'Submitted') { if (localStorage.getItem(OPEN_INTAKE_KEY) === id) localStorage.removeItem(OPEN_INTAKE_KEY) }
    else localStorage.setItem(OPEN_INTAKE_KEY, id)
  } catch { /* ignore */ }
}
export function syncIntakeClient(s: State, intake: Intake) {
  const name = String(intake.answers['client.name'] || '').trim()
  const email = String(intake.answers['client.email'] || '').trim()
  const phone = String(intake.answers['client.phone'] || '').trim()
  const city = String(intake.answers['client.city'] || '').trim()
  if (intake.contactId) {
    const c = s.contacts.find(x => x.id === intake.contactId)
    if (c && !c.archived) {
      if (name && !c.name) c.name = name
      if (email && !c.email) c.email = email
      if (phone && !c.phone) c.phone = phone
      if (city && !c.city) c.city = city
    }
    return
  }
  if (!email || !email.includes('@')) return
  let c = s.contacts.find(x => !x.archived && x.email.toLowerCase() === email.toLowerCase())
  if (!c) {
    if (!name) return
    c = { id: 'c' + uid(), name, email, phone, city, relation: String(intake.answers['client.relation'] || ''), source: 'Questionnaire (in progress)', notes: '', createdAt: today() }
    s.contacts.push(c)
  }
  intake.contactId = c.id
  s.files.filter(f => f.intakeId === intake.id).forEach(f => { f.contactId = c!.id })
}
export function purgeOrphanFiles(s: State, intakeId: string) {
  const i = s.intakes.find(x => x.id === intakeId)
  const ids = new Set((i?.persons || []).map(p => p.id))
  if (i?.draftAdd?.person.id) ids.add(i.draftAdd.person.id)
  s.files = s.files.filter(f => f.intakeId !== intakeId || !f.personId || ids.has(f.personId))
}
