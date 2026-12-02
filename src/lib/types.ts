export type LineSlug = 'research' | 'tree' | 'mediation' | 'preservation' | 'retrieval'
export type Unit = 'flat' | 'hour' | 'item' | 'session'
export type Pkg = { id: string; line: LineSlug; name: string; desc: string; unit: Unit; price: number; includes: string[]; featured?: boolean; active: boolean }

export const STAGES = ['New inquiry', 'Consultation booked', 'Quote sent', 'Accepted', 'Lost'] as const
export type Stage = (typeof STAGES)[number]
export const RESEARCH_STAGES = ['Intake & agreement', 'Research plan', 'Records search', 'Analysis & evidence review', 'Report writing', 'Delivered'] as const
export type ResearchStage = (typeof RESEARCH_STAGES)[number]

export type Contact = { id: string; name: string; email: string; phone: string; city: string; relation: string; source: string; notes: string; newsletter?: boolean; createdAt: string; archived?: boolean }
export type Lead = { id: string; contactId: string; title: string; line: LineSlug; value: number; stage: Stage; source: string; notes: string; createdAt: string; quoteId?: string }
export type QItem = { id: string; pkgId?: string; desc: string; qty: number; unit: Unit; price: number }
export type Quote = {
  id: string; number: string; contactId: string; leadId?: string; title: string; items: QItem[]; discountPct: number; depositPct: number
  validUntil: string; scope: string; hoursAuthorized: number; deliverables: string[]; timeline: string; terms: string; notes: string
  status: 'Draft' | 'Sent' | 'Viewed' | 'Accepted' | 'Declined'; createdAt: string; sentAt?: string; acceptedAt?: string; signedBy?: string; declineReason?: string
  projectId?: string; invoiceId?: string
}
export type Invoice = { id: string; number: string; contactId: string; projectId?: string; quoteId?: string; label: string; items: QItem[]; issue: string; due: string; status: 'Draft' | 'Sent' | 'Paid'; paidDate?: string; method?: string }

export type Objective = { id: string; text: string; status: 'Open' | 'In progress' | 'Resolved' | 'Brick wall' }
export type LogEntry = { id: string; date: string; objectiveId?: string; person: string; repository: string; search: string; citation: string; result: 'Positive' | 'Negative' | 'Inconclusive'; hours: number; next: string }
export type DelType = 'Research report' | 'Pedigree chart' | 'Family group sheets' | 'Timeline' | 'Research log' | 'Document copies' | 'GEDCOM file' | 'Family book' | 'Other'
export type Deliverable = { id: string; title: string; type: DelType; status: 'Not started' | 'In progress' | 'Ready for review' | 'Delivered'; due: string; delivered?: string }
export type Task = { id: string; title: string; due: string; done: boolean }
export type Project = {
  id: string; code: string; name: string; contactId: string; intakeId?: string; quoteId?: string; line: LineSlug
  status: 'Active' | 'On hold' | 'Completed'; stage: ResearchStage; budget: number; hoursAuthorized: number; start: string; due: string; summary: string
  onboarding: { agreement: boolean; retainer: boolean; intake: boolean; plan: boolean }
  objectives: Objective[]; log: LogEntry[]; deliverables: Deliverable[]; tasks: Task[]; portal: boolean
}

export type FileItem = { id: string; field?: string; name: string; size: number; type: string; date: string; label: string; note: string; by: string; intakeId?: string; contactId?: string; personId?: string; hasBlob: boolean }
export type Person = {
  id: string; slot?: number; role: 'subject' | 'ancestor' | 'spouse' | 'child' | 'sibling' | 'other'; relation: string
  given: string; surname: string; maiden: string; aliases: string; sex: string; confidence: string
  birthDate: string; birthPlace: string; marriageDate: string; marriagePlace: string; spouseName: string; deathDate: string; deathPlace: string; burial: string
  religion: string; occupation: string; military: string; immigration: string; naturalization: string; residences: string; notes: string
}
export type Intake = {
  draftAdd?: { person: Person; rel: string }

  id: string; contactId: string; projectId?: string; status: 'Not started' | 'In progress' | 'Submitted'; step: number
  createdAt: string; updatedAt: string; submittedAt?: string; answers: Record<string, any>; persons: Person[]
}
export type Activity = { id: string; entity: 'lead' | 'contact' | 'project' | 'invoice' | 'quote' | 'intake'; entityId: string; text: string; date: string; by: string; kind: 'note' | 'call' | 'email' | 'meeting' | 'system' }
export type BackupDest = { target: 'Google Drive' | 'Dropbox' | 'Own server'; connected: boolean; path: string; schedule: 'Daily' | 'Weekly' | 'Manual'; last?: string }
export type BackupRun = { id: string; date: string; target: string; sizeKb: number; status: 'OK' }
export type Review = { id: string; author: string; rating: number; text: string; date: string; fictional: boolean }
export type Consultation = { id: string; contactId: string; leadId?: string; type: string; date: string; time: string; duration: number; notes: string; status: 'Scheduled' | 'Completed' | 'Canceled'; createdAt: string }
export type GoogleSettings = { placeId: string; profileUrl: string; connected: boolean; connectedAt?: string; showOnSite: boolean; minStars: number; showCount: number; lastRefresh?: string }

export type Settings = {
  userName: string
  business: { name: string; owner: string; email: string; phone: string; address: string; hours: string; mapUrl: string }
  google: GoogleSettings
  catalog: Pkg[]
  quote: { prefix: string; validDays: number; depositPct: number; terms: string; hourly: number; seq?: number }
  invoice: { prefix: string; terms: number; footer: string; seq?: number }
  projectSeq?: number
  payments: { provider: 'Stripe' | 'Square' | 'ACH only'; mode: 'Demo' | 'Live'; publishableKey: string; acceptCard: boolean; acceptAch: boolean; connected: boolean }
  portal: { enabled: boolean; showInvoices: boolean; showFiles: boolean; showTree: boolean }
  notify: { newInquiry: boolean; intakeSubmitted: boolean; quoteAccepted: boolean; invoicePaid: boolean }
  backup: { primary: BackupDest; secondary: BackupDest; encrypt: boolean }
}
export type State = {
  v: 1; settings: Settings; contacts: Contact[]; leads: Lead[]; quotes: Quote[]; invoices: Invoice[]; projects: Project[]; intakes: Intake[]
  files: FileItem[]; activity: Activity[]; backups: BackupRun[]; reviews: Review[]; consultations: Consultation[]
}
export const emptyPerson = (o: Partial<Person> = {}): Person => ({
  id: 'x' + Math.random().toString(36).slice(2, 9), role: 'ancestor', relation: '', given: '', surname: '', maiden: '', aliases: '', sex: '', confidence: '',
  birthDate: '', birthPlace: '', marriageDate: '', marriagePlace: '', spouseName: '', deathDate: '', deathPlace: '', burial: '',
  religion: '', occupation: '', military: '', immigration: '', naturalization: '', residences: '', notes: '', ...o,
})
