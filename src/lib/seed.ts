import type { Activity, Contact, FileItem, Intake, Invoice, Lead, LineSlug, LogEntry, Person, Project, Quote, QItem, ResearchStage, State, Deliverable } from './types'
import { emptyPerson } from './types'
import { CATALOG, DEFAULT_TERMS, BIZ } from './content'
import { DEFAULT_GOOGLE, SAMPLE_REVIEWS } from './demo'
import { addDays, today } from './util'
import { shortSlot } from './genea'

const d = (n: number) => addDays(today(), n)
const M = ['William', 'James', 'Robert', 'Charles', 'George', 'Henry', 'Frank', 'Walter', 'Arthur', 'Joseph', 'Thomas', 'Edward', 'John', 'Samuel', 'Albert']
const W = ['Mary', 'Margaret', 'Elizabeth', 'Anna', 'Helen', 'Ruth', 'Florence', 'Ida', 'Clara', 'Alice', 'Martha', 'Sarah', 'Louise', 'Edna', 'Dorothy']
const JOBS = ['farmer', 'railroad section hand', 'blacksmith', 'schoolteacher', 'miner', 'carpenter', 'store clerk', 'ranch hand', 'seamstress', 'homemaker', 'mill worker', 'telegraph operator', 'bookkeeper', 'cattle rancher', 'dressmaker']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
type TreeOpts = { id: string; given: string; sex: 'Female' | 'Male'; by: number; surname: string; fam: string[]; places: string[]; subjectPlace: string; seed: number; slots?: number[]; living?: number[] }
function tree(o: TreeOpts): Person[] {
  const out: Person[] = []
  const r = (n: number, m: number) => ((o.seed * 9301 + n * 49297) % 233280) % m
  const sur = (n: number): string => { const male: Record<number, string> = { 1: o.surname, 2: o.surname, 4: o.surname, 6: o.fam[0], 8: o.surname, 10: o.fam[1], 12: o.fam[0], 14: o.fam[2] }; const f: Record<number, string> = { 3: o.fam[0], 5: o.fam[1], 7: o.fam[2], 9: o.fam[3], 11: o.fam[4], 13: o.fam[5], 15: o.fam[6] }; return n % 2 === 0 || n === 1 ? male[n] : f[n] }
  const husband = (n: number) => sur(n - 1)
  const place = (n: number) => n === 1 ? o.subjectPlace : o.places[(n >> 1) % o.places.length]
  for (let n = 1; n <= 15; n++) {
    const gen = Math.floor(Math.log2(n)); const female = n !== 1 ? n % 2 === 1 : o.sex === 'Female'
    const by = o.by - [0, 28, 57, 87][gen] - r(n, 5) + (n === 1 ? 0 : 2)
    const dy = by + 58 + r(n + 3, 27); const dead = n !== 1 && dy < 2026 && !(o.living || []).includes(n)
    const given = (female ? W : M)[(n * 3 + o.seed) % 15]
    const pl = place(n); const foreign = /Ireland|Germany|Italy|Mexico|Scotland|Sweden|Poland|England/.test(pl)
    const exact = gen <= 1 || r(n, 3) === 0
    const bd = exact ? `${1 + r(n, 27)} ${MON[r(n + 1, 12)]} ${by}` : `abt ${by}`
    const mate = n % 2 === 0 ? n + 1 : n - 1
    const p = emptyPerson({
      slot: n, role: n === 1 ? 'subject' : 'ancestor', relation: n === 1 ? 'Subject' : shortSlot(n), given: n === 1 ? o.given : given, surname: female && n > 1 ? husband(n) || sur(n) : sur(n),
      maiden: female && n > 1 ? sur(n) : '', sex: female ? 'Female' : 'Male', confidence: gen <= 2 ? 'Documented (I have a record)' : r(n, 2) ? 'Family story / memory' : 'Best guess',
      birthDate: bd, birthPlace: pl, deathDate: dead ? (exact ? `${1 + r(n + 5, 27)} ${MON[r(n + 2, 12)]} ${dy}` : `abt ${dy}`) : '', deathPlace: dead ? place(n) : '',
      burial: dead ? `${pl.split(',')[0]} Cemetery` : '', occupation: gen === 0 ? '' : JOBS[(n * 5 + o.seed) % JOBS.length],
      religion: gen >= 1 ? (foreign ? 'Catholic' : ['Methodist', 'Baptist', 'Presbyterian', 'Lutheran'][r(n, 4)]) : '',
      marriageDate: gen >= 1 ? `abt ${by + 22 + r(n, 4)}` : '', marriagePlace: gen >= 1 ? place(mate) : '', spouseName: '',
      immigration: foreign && gen === 3 ? `Arrived ${by + 20}, port of ${/Ireland|Scotland|England/.test(pl) ? 'New York' : /Mexico/.test(pl) ? 'Nogales, Arizona (border crossing)' : 'Baltimore'}` : '',
      naturalization: foreign && gen === 3 ? `${by + 28}, county court` : '', military: gen === 2 && n % 2 === 0 && by > 1880 && by < 1900 ? 'WWI, U.S. Army' : gen === 1 && n === 2 && by < 1930 ? 'WWII, U.S. Navy' : '',
      residences: gen >= 1 ? `${pl.split(',')[0]} ${by + 20}–${by + 40}` : '', notes: n === 2 ? 'Family says he worked on the railroad before settling down.' : '',
    })
    out.push(p)
  }
  for (let n = 2; n <= 14; n += 2) { const h = out[n - 1], w = out[n]; h.spouseName = `${w.given} ${w.maiden}`; w.spouseName = `${h.given} ${h.surname}`; w.marriageDate = h.marriageDate; w.marriagePlace = h.marriagePlace }
  const keep = o.slots ? new Set(o.slots) : null
  return out.filter(p => !keep || keep.has(p.slot!))
}
const person = (ps: Person[], n: number) => ps.find(p => p.slot === n)!

const ans = (o: Record<string, any>): Record<string, any> => ({ ...o })
const L = (id: string, ds: number, person: string, repository: string, search: string, citation: string, result: LogEntry['result'], hours: number, next: string): LogEntry => ({ id, date: d(ds), person, repository, search, citation, result, hours, next })
const DEL = (id: string, title: string, type: Deliverable['type'], status: Deliverable['status'], due: number): Deliverable => ({ id, title, type, status, due: d(due), delivered: status === 'Delivered' ? d(due) : undefined })
const T = (id: string, title: string, due: number, done = false) => ({ id, title, due: d(due), done })
const it = (id: string, desc: string, qty: number, unit: QItem['unit'], price: number): QItem => ({ id, desc, qty, unit, price })
const pk = (id: string) => CATALOG.find(p => p.id === id)!
const qi = (id: string, qty = 1): QItem => { const p = pk(id); return { id: 'qi-' + id + Math.random().toString(36).slice(2, 5), pkgId: id, desc: p.name, qty, unit: p.unit, price: p.price } }

export function seed(): State {
  const contacts: Contact[] = [
    { id: 'c1', name: 'Linda Hargrove', email: 'linda.hargrove@example.com', phone: '(760) 555-0142', city: 'Needles, CA', relation: 'It is me / my own line', source: 'Referral', notes: 'Retired teacher. Wants to find where the Hargroves came from before the family reunion next summer.', createdAt: d(-62) },
    { id: 'c2', name: 'Marcus Bellamy', email: 'marcus.bellamy@example.com', phone: '(602) 555-0177', city: 'Phoenix, AZ', relation: 'It is me / my own line', source: 'Website', notes: 'DNA test showed half-siblings he did not know. Prefers phone calls.', createdAt: d(-45) },
    { id: 'c3', name: 'Teresa Villanueva', email: 'teresa.villanueva@example.com', phone: '(928) 555-0119', city: 'Yuma, AZ', relation: 'Child or grandchild', source: 'Facebook group', notes: 'Building a book for her mother’s 80th birthday.', createdAt: d(-96) },
    { id: 'c4', name: 'Owen Calloway', email: 'owen.calloway@example.com', phone: '(442) 555-0163', city: 'Palm Springs, CA', relation: 'It is me / my own line', source: 'Website', notes: 'Completed a starter project; may come back for the maternal side.', createdAt: d(-150) },
    { id: 'c5', name: 'Helen Marchetti', email: 'helen.marchetti@example.com', phone: '(702) 555-0134', city: 'Las Vegas, NV', relation: 'Child or grandchild', source: 'Referral', notes: 'Boxes of photos and papers from her late mother’s house.', createdAt: d(-30) },
    { id: 'c6', name: 'Gerald Whitfield', email: 'gerald.whitfield@example.com', phone: '(951) 555-0188', city: 'Riverside, CA', relation: 'Sibling', source: 'Website', notes: 'Wants to locate his brother’s birth family records.', createdAt: d(-14) },
    { id: 'c7', name: 'Nathan Brooks', email: 'nathan.brooks@example.com', phone: '(480) 555-0105', city: 'Mesa, AZ', relation: 'It is me / my own line', source: 'Website', notes: 'Tree on Ancestry has grown messy.', createdAt: d(-9) },
    { id: 'c8', name: 'Carla Jimenez', email: 'carla.jimenez@example.com', phone: '(213) 555-0126', city: 'Los Angeles, CA', relation: 'Cousin or other relative', source: 'Website', notes: '', createdAt: d(-2) },
    { id: 'c9', name: 'David Okafor', email: 'david.okafor@example.com', phone: '(619) 555-0150', city: 'San Diego, CA', relation: 'Parent', source: 'Referral', notes: 'Consultation booked for later this week.', createdAt: d(-6) },
    { id: 'c10', name: 'Rosa Delgado', email: 'rosa.delgado@example.com', phone: '(559) 555-0171', city: 'Fresno, CA', relation: '', source: 'Website', notes: 'Decided to wait until spring.', createdAt: d(-40) },
  ]
  const places = {
    h: ['Muskingum County, Ohio', 'County Cork, Ireland', 'Hesse, Germany', 'Hamilton County, Indiana', 'Franklin County, Pennsylvania', 'Perry County, Ohio', 'Greene County, Tennessee', 'Cumberland County, Maine'],
    b: ['Cook County, Illinois', 'Jefferson County, Alabama', 'Macon County, Georgia', 'Scott County, Mississippi', 'Hinds County, Mississippi', 'Dallas County, Alabama', 'Orange County, North Carolina', 'Marshall County, Tennessee'],
    v: ['Hermosillo, Sonora, Mexico', 'Ures, Sonora, Mexico', 'Altar, Sonora, Mexico', 'Tucson, Pima County, Arizona', 'Yuma, Yuma County, Arizona', 'Nogales, Santa Cruz County, Arizona', 'Magdalena, Sonora, Mexico', 'Caborca, Sonora, Mexico'],
    c: ['Lancaster County, Pennsylvania', 'Kent, England', 'Dumfries, Scotland', 'Wayne County, Indiana', 'Bucks County, Pennsylvania', 'Fayette County, Ohio', 'Orange County, Vermont', 'Franklin County, Massachusetts'],
    m: ['Palermo, Sicily, Italy', 'Napoli, Campania, Italy', 'Cook County, Illinois', 'Kenosha County, Wisconsin', 'Racine County, Wisconsin', 'Milwaukee County, Wisconsin', 'Genoa, Liguria, Italy', 'Erie County, New York'],
  }
  const T1 = tree({ id: 'h', given: 'Linda', sex: 'Female', by: 1958, surname: 'Hargrove', fam: ['Pruitt', 'Voss', 'Kessler', 'Lindqvist', 'Brennan', 'Moreau', 'Dunleavy'], places: places.h, subjectPlace: 'Barstow, San Bernardino County, California', seed: 3, living: [3] })
  const T2 = tree({ id: 'b', given: 'Marcus', sex: 'Male', by: 1983, surname: 'Bellamy', fam: ['Tolliver', 'Haywood', 'Pickett', 'Rudd', 'Mabry', 'Sutter', 'Crane'], places: places.b, subjectPlace: 'Phoenix, Maricopa County, Arizona', seed: 7, slots: [1, 2, 3, 4, 5, 6, 7], living: [2, 3] })
  const T3 = tree({ id: 'v', given: 'Teresa', sex: 'Female', by: 1971, surname: 'Villanueva', fam: ['Acosta', 'Robles', 'Montaño', 'Bustamante', 'Salazar', 'Ibarra', 'Quiroz'], places: places.v, subjectPlace: 'Yuma, Yuma County, Arizona', seed: 11, living: [3] })
  const T4 = tree({ id: 'c', given: 'Owen', sex: 'Male', by: 1966, surname: 'Calloway', fam: ['Whitcomb', 'Ellery', 'Hobart', 'Dunmore', 'Tarrant', 'Fenwick', 'Lyle'], places: places.c, subjectPlace: 'Palm Springs, Riverside County, California', seed: 5, slots: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] })
  const T5 = tree({ id: 'm', given: 'Helen', sex: 'Female', by: 1964, surname: 'Marchetti', fam: ['Rinaldi', 'Costa', 'Novak', 'Esposito', 'Bianchi', 'Hartmann', 'Greco'], places: places.m, subjectPlace: 'Chicago, Cook County, Illinois', seed: 9, slots: [1, 2, 3, 4, 5, 6, 7] })
  const withSpouseKids = (ps: Person[], extra: Person[]) => [...ps, ...extra]
  const kidsH = [emptyPerson({ role: 'child', relation: 'Child', given: 'Megan', surname: 'Hargrove', sex: 'Female', birthDate: '3 Jun 1984', birthPlace: 'Needles, California' }), emptyPerson({ role: 'child', relation: 'Child', given: 'Daniel', surname: 'Hargrove', sex: 'Male', birthDate: '19 Nov 1987', birthPlace: 'Needles, California' }), emptyPerson({ role: 'spouse', relation: 'Spouse', given: 'Richard', surname: 'Hargrove', sex: 'Male', birthDate: '8 Feb 1955', birthPlace: 'Kingman, Arizona', marriageDate: '12 Aug 1981', marriagePlace: 'Needles, California', deathDate: '2019', occupation: 'BNSF railroad engineer' }), emptyPerson({ role: 'sibling', relation: 'Sibling', given: 'Carol', surname: 'Hargrove', sex: 'Female', birthDate: '1961', birthPlace: 'Barstow, California' })]
  const kidsV = [emptyPerson({ role: 'sibling', relation: 'Sibling', given: 'Ramón', surname: 'Villanueva', sex: 'Male', birthDate: '1968', birthPlace: 'Yuma, Arizona' }), emptyPerson({ role: 'child', relation: 'Child', given: 'Sofia', surname: 'Reyes', sex: 'Female', birthDate: '1996', birthPlace: 'Yuma, Arizona' })]
  const mkI = (id: string, contactId: string, projectId: string | undefined, status: Intake['status'], persons: Person[], a: Record<string, any>, step: number, ago: number): Intake => ({ id, contactId, projectId, status, step, createdAt: new Date(Date.now() - (ago + 4) * 864e5).toISOString(), updatedAt: new Date(Date.now() - ago * 864e5).toISOString(), submittedAt: status === 'Submitted' ? new Date(Date.now() - ago * 864e5).toISOString() : undefined, answers: a, persons })
  const consent = ['I authorize Sister Family History to research the people named here.', 'I understand records and results are not guaranteed, and that family stories are treated as clues.', 'I will not share account passwords, and I will share only information I am entitled to share about living people.', 'Sister Family History may keep my information and files confidential for this project.']
  const intakes: Intake[] = [
    mkI('in1', 'c1', 'p1', 'Submitted', withSpouseKids(T1, kidsH), ans({
      'client.name': 'Linda Hargrove', 'client.email': 'linda.hargrove@example.com', 'client.phone': '(760) 555-0142', 'client.city': 'Needles, California', 'client.relation': 'It is me / my own line', 'client.contactPref': 'Email',
      'goal.types': ['Find or extend my ancestors', 'Locate records that are not online', 'Write a family book or report'], 'goal.focus': 'Walter Hargrove, born about 1906 in Muskingum County, Ohio. My grandfather. I know nothing about his parents.',
      'goal.question': 'Who were the parents of Walter Hargrove (born abt 1906, Muskingum County, Ohio)?', 'goal.success': 'A documented line back at least two more generations, to share at the Hargrove reunion next summer.', 'goal.geo': 'Ohio and Pennsylvania, 1800–1920', 'goal.referral': 'Referral from a friend at the Mohave County genealogy society',
      'rec.types': ['Birth, baptism or christening certificates', 'Obituaries and funeral cards', 'Family Bible pages', 'Photographs (including backs with writing)'], 'rec.bible': 'Yes', 'rec.bibleWho': 'My cousin Janet in Zanesville has it. Entries start in 1871.', 'rec.photos': 'About 40 photos from Grandma Hargrove’s album, many with names on the back.',
      'story.list': [{ _id: 's1', who: 'Aunt June', about: 'Great-grandfather', text: 'He walked from Ohio to Indiana with two mules after a fire took the farm.', trust: 'Not sure' }, { _id: 's2', who: 'My father', about: 'The Hargrove name', text: 'Originally spelled Hargrave until a clerk changed it.', trust: 'Probably true' }],
      'story.origins': 'Ohio farm families with some Irish on my grandmother’s side.', 'dna.tested': 'Yes', 'dna.companies': ['AncestryDNA'], 'dna.taker': 'Me (living)', 'dna.matches': [{ _id: 'm1', name: 'J. Hargrove', cm: '212', rel: '1st–2nd cousin', tree: 'https://www.ancestry.com/', note: 'Shares surname; tree goes back to 1850 in Perry County, Ohio' }], 'dna.question': 'Confirm which Hargrove family in Ohio we belong to.', 'dna.share': 'Yes',
      'prior.trees': [{ _id: 't1', site: 'Ancestry', url: 'https://www.ancestry.com/', note: 'Mine. Some hints I am not sure about.' }, { _id: 't2', site: 'FamilySearch', url: 'https://www.familysearch.org/', note: 'Cousin Janet’s branch' }], 'prior.found': 'Walter appears in the 1940 census in Needles with his wife Ida.', 'prior.searched': 'Ohio birth index, Ancestry hints, Find a Grave', 'q.walls': [{ _id: 'w1', who: 'Walter Hargrove', problem: 'Parents unknown', tried: 'Census searches and Ohio birth index. Spelling may be Hargrave.' }], 'q.priority': 'Walter’s parents.',
      'q.deliver': ['Written research report with source citations', 'Pedigree chart', 'Family group sheets', 'GEDCOM file'], 'q.audience': 'My family', 'q.onsite': 'Maybe', 'plan.sensitive': [], 'plan.sensitiveNote': 'None. Happy to share the report with the whole family.', 'plan.budget': '$1,000 – $2,500', 'plan.hours': '20 hours', 'plan.deadline': 'Family reunion, June', 'plan.rush': 'No', 'plan.consent': consent, 'plan.signature': 'Linda Hargrove',
    }), 11, 40),
    mkI('in2', 'c2', 'p2', 'Submitted', T2, ans({
      'client.name': 'Marcus Bellamy', 'client.email': 'marcus.bellamy@example.com', 'client.phone': '(602) 555-0177', 'client.city': 'Phoenix, Arizona', 'client.relation': 'It is me / my own line', 'client.contactPref': 'Phone call',
      'goal.types': ['Understand DNA results', 'Find a birth family or unknown parent', 'Talk through a sensitive discovery'], 'goal.focus': 'Marcus Bellamy, born 1983, Phoenix. DNA shows two half-siblings I did not know about.', 'goal.question': 'Who is the biological relative connecting me to two half-siblings on AncestryDNA?', 'goal.success': 'Understand how we are related and prepare to contact them respectfully.',
      'rec.types': ['DNA match lists or screenshots'], 'rec.bible': 'No', 'dna.tested': 'Yes', 'dna.companies': ['AncestryDNA', '23andMe'], 'dna.taker': 'Me (living)', 'dna.kit': 'Ancestry kit ending 4417', 'dna.matches': [{ _id: 'm1', name: 'Kendra T.', cm: '1,742', rel: 'Half sibling', tree: '', note: 'No tree. Lives in Texas.' }, { _id: 'm2', name: 'R. Tolliver', cm: '1,688', rel: 'Half sibling', tree: '', note: 'Shared matches on my father’s side' }], 'dna.question': 'Identify the shared parent.', 'dna.share': 'Yes',
      'prior.searched': 'Asked my father directly; he does not want to talk about it.', 'q.priority': 'Identify the shared parent.', 'q.deliver': ['Written research report with source citations', 'Timeline for a person or couple'], 'q.audience': 'Me',
      'plan.sensitive': ['An unexpected DNA result', 'Discuss certain findings by phone before writing them down'], 'plan.sensitiveNote': 'Please call me before putting names in writing. My father may not want this shared.', 'plan.budget': '$500 – $1,000', 'plan.hours': 'Consultation first', 'plan.deadline': 'No rush', 'plan.rush': 'No', 'plan.consent': consent, 'plan.signature': 'Marcus Bellamy',
    }), 7, 25),
    mkI('in3', 'c3', 'p3', 'Submitted', withSpouseKids(T3, kidsV), ans({
      'client.name': 'Teresa Villanueva', 'client.email': 'teresa.villanueva@example.com', 'client.phone': '(928) 555-0119', 'client.city': 'Yuma, Arizona', 'client.relation': 'Child or grandchild', 'client.contactPref': 'Text message',
      'goal.types': ['Find or extend my ancestors', 'Write a family book or report', 'Preserve photos and documents'], 'goal.focus': 'My mother, Teresa’s mother, and the Villanueva line from Sonora.', 'goal.question': 'Document four generations of my mother’s family from Sonora and Yuma for a family book.', 'goal.success': 'A book for my mother’s 80th birthday.', 'goal.geo': 'Sonora, Mexico and Yuma, Arizona, 1850–1960',
      'rec.types': ['Birth, baptism or christening certificates', 'Marriage licenses or certificates', 'Photographs (including backs with writing)', 'Church or cemetery records'], 'rec.bible': 'No', 'rec.photos': 'Studio portraits from Hermosillo, 1920s.', 'story.list': [{ _id: 's1', who: 'My mother', about: 'Great-grandfather', text: 'He crossed at Nogales in 1912 during the revolution and worked on irrigation canals near Yuma.', trust: 'Probably true' }],
      'story.origins': 'Sonora, Mexico. Spanish and Opata ancestors, according to my grandmother.', 'dna.tested': 'No', 'prior.trees': [{ _id: 't1', site: 'FamilySearch', url: 'https://www.familysearch.org/', note: 'Started by my aunt. Good to the grandparents.' }], 'q.deliver': ['Written research report with source citations', 'Pedigree chart', 'Family group sheets', 'Family history book or narrative'], 'q.audience': 'A book or publication',
      'plan.sensitive': [], 'plan.budget': '$1,000 – $2,500', 'plan.hours': '20 hours', 'plan.deadline': 'Mother’s 80th birthday in March', 'plan.rush': 'No', 'plan.consent': consent, 'plan.signature': 'Teresa Villanueva',
    }), 10, 70),
    mkI('in4', 'c4', 'p4', 'Submitted', T4, ans({ 'client.name': 'Owen Calloway', 'client.email': 'owen.calloway@example.com', 'client.city': 'Palm Springs, California', 'goal.focus': 'Whitcomb line (my mother’s father).', 'goal.question': 'Find the parents of Henry Whitcomb, born abt 1880 in Lancaster County, Pennsylvania.', 'q.deliver': ['Written research report with source citations', 'Pedigree chart'], 'plan.budget': '$500 – $1,000', 'plan.hours': '10 hours', 'plan.consent': consent, 'plan.signature': 'Owen Calloway' }), 8, 140),
    mkI('in5', 'c5', 'p5', 'In progress', T5, ans({ 'client.name': 'Helen Marchetti', 'client.email': 'helen.marchetti@example.com', 'client.phone': '(702) 555-0134', 'client.city': 'Las Vegas, Nevada', 'client.relation': 'Child or grandchild', 'goal.types': ['Preserve photos and documents', 'Check or clean up my tree'], 'goal.focus': 'My mother’s Marchetti family from Chicago; boxes of photos and papers.', 'rec.types': ['Photographs (including backs with writing)', 'Letters, postcards or diaries', 'Obituaries and funeral cards'], 'rec.bible': 'No', 'rec.photos': 'Three boxes, roughly 400 photos, many unlabeled.', 'prior.trees': [{ _id: 't1', site: 'Ancestry', url: 'https://www.ancestry.com/', note: 'Needs clean-up; merged duplicates in 2023' }] }), 3, 3),
    mkI('in6', 'c6', undefined, 'Not started', [emptyPerson({ slot: 1, role: 'subject', relation: 'Subject' })], ans({ 'client.name': 'Gerald Whitfield', 'client.email': 'gerald.whitfield@example.com' }), 0, 1),
    mkI('in7', 'c8', undefined, 'Not started', [emptyPerson({ slot: 1, role: 'subject', relation: 'Subject' })], ans({ 'client.name': 'Carla Jimenez', 'client.email': 'carla.jimenez@example.com' }), 0, 2),
  ]
  const f = (id: string, intakeId: string, contactId: string, name: string, size: number, type: string, label: string, by: string, ago: number, personId?: string, field?: string): FileItem => ({ id, intakeId, contactId, name, size, type, label, by, date: d(-ago), personId, field, note: '', hasBlob: false })
  const files: FileItem[] = [
    f('f1', 'in1', 'c1', 'Hargrove_Walter_Obituary_1971.pdf', 412000, 'application/pdf', 'Obituary / funeral card', 'Client', 40, person(T1, 4).id),
    f('f2', 'in1', 'c1', 'Hargrove_Family_Bible_Title_Page.jpg', 1840000, 'image/jpeg', 'Family Bible page', 'Client', 40, undefined, 'rec.files'),
    f('f3', 'in1', 'c1', 'Hargrove_Family_Bible_1871-1925.jpg', 2210000, 'image/jpeg', 'Family Bible page', 'Client', 40, undefined, 'rec.files'),
    f('f4', 'in1', 'c1', 'Pruitt_Ida_Marriage_1928.pdf', 288000, 'application/pdf', 'Certificate (birth, marriage, death)', 'Client', 39, person(T1, 5).id),
    f('f5', 'in1', 'c1', 'Hargrove_Album_Page_3.jpg', 1320000, 'image/jpeg', 'Photograph', 'Client', 39, person(T1, 4).id),
    f('f6', 'in2', 'c2', 'AncestryDNA_Matches_Screenshot.png', 740000, 'image/png', 'DNA results or match list', 'Client', 25, undefined, 'dna.files'),
    f('f7', 'in3', 'c3', 'Villanueva_Studio_Portrait_1924.jpg', 960000, 'image/jpeg', 'Photograph', 'Client', 70, person(T3, 6).id),
    f('f8', 'in3', 'c3', 'Acosta_Maria_Baptism_Hermosillo_1898.pdf', 356000, 'application/pdf', 'Certificate (birth, marriage, death)', 'Client', 69, person(T3, 7).id),
    f('f9', 'in3', 'c3', 'Villanueva_Grandfather_Border_Crossing_1912.pdf', 301000, 'application/pdf', 'Immigration / naturalization', 'Client', 69, person(T3, 4).id),
    f('f10', 'in5', 'c5', 'Marchetti_Box1_Photos_Scan01.jpg', 2900000, 'image/jpeg', 'Photograph', 'Client', 3, undefined, 'rec.files'),
    f('f11', 'in5', 'c5', 'Marchetti_Letter_1952.pdf', 520000, 'application/pdf', 'Letter / diary', 'Client', 3, undefined, 'rec.files'),
    f('f12', 'in4', 'c4', 'Calloway_Whitcomb_Henry_Census_1900.pdf', 330000, 'application/pdf', 'Census / church record', 'Alice Coltharp Dean', 120, person(T4, 6).id),
  ]
  const projects: Project[] = [
    { id: 'p1', code: 'HARG-1', name: 'Hargrove paternal line: Ohio origins', contactId: 'c1', intakeId: 'in1', quoteId: 'q1', line: 'research', status: 'Active', stage: 'Records search', budget: 1350, hoursAuthorized: 20, start: d(-38), due: d(21), summary: 'Identify the parents of Walter Hargrove and extend the line two generations, with a citation-based report and family group sheets.',
      onboarding: { agreement: true, retainer: true, intake: true, plan: true },
      objectives: [{ id: 'o1', text: 'Who were the parents of Walter Hargrove (b. abt 1906, Muskingum County, Ohio)?', status: 'In progress' }, { id: 'o2', text: 'Confirm the Hargrove / Hargrave spelling change', status: 'Open' }, { id: 'o3', text: 'Locate the 1871 Bible entries and compare with civil records', status: 'Resolved' }],
      log: [L('l1', -35, 'Walter Hargrove', 'Family Bible (cousin Janet Hargrove, Zanesville)', 'Transcribed birth and marriage entries 1871–1925', 'Hargrove family Bible, entries 1871–1925; privately held by J. Hargrove, Zanesville, Ohio', 'Positive', 1.5, 'Compare with Ohio county birth index'),
        L('l2', -31, 'Walter Hargrove', 'FamilySearch', '1910 and 1920 U.S. census, Muskingum and Perry counties, Hargrove / Hargrave', '1910 U.S. census, Perry County, Ohio, population schedule, Harrison Twp., ED 112, p. 7B', 'Positive', 2.5, 'Look for same household in 1900'),
        L('l3', -27, 'Samuel Hargrove', 'Ohio History Connection', 'Death index 1908–1944, Hargrove, Muskingum County', 'Ohio, Deaths 1908–1953, index and images', 'Negative', 1, 'Try spelling Hargrave'),
        L('l4', -22, 'Walter Hargrove', 'Muskingum County Probate Court', 'Probate index, Hargrove/Hargrave estates 1920–1940', 'Muskingum Co., Ohio, probate case files, estate of Samuel Hargrave, 1927', 'Positive', 3, 'Obtain copy of will and inventory'),
        L('l5', -14, 'Samuel Hargrave', 'Zanesville Times Recorder (newspapers)', 'Obituary Samuel Hargrave, March 1927', 'Obituary, Zanesville Times Recorder, 14 Mar 1927, p. 3', 'Positive', 1.5, 'Identify named survivors'),
        L('l6', -6, 'Walter Hargrove', 'Perry County Recorder (retrieval)', 'Land deeds Hargrave 1900–1925', 'Perry Co., Ohio, deed records vol. 61, p. 212', 'Inconclusive', 2, 'Search adjoining township')],
      deliverables: [DEL('d1', 'Research report with citations', 'Research report', 'In progress', 14), DEL('d2', 'Pedigree chart (4 generations)', 'Pedigree chart', 'Ready for review', 10), DEL('d3', 'Family group sheets', 'Family group sheets', 'In progress', 14), DEL('d4', 'Annotated research log', 'Research log', 'In progress', 21), DEL('d5', 'GEDCOM file', 'GEDCOM file', 'Not started', 21)],
      tasks: [T('t1', 'Obtain will and inventory from Muskingum probate', -3, true), T('t2', 'Call Linda with interim findings', 3), T('t3', 'Draft report outline', 7)], portal: true },
    { id: 'p2', code: 'BELL-1', name: 'DNA discovery & communication preparation', contactId: 'c2', intakeId: 'in2', quoteId: 'q2', line: 'mediation', status: 'Active', stage: 'Analysis & evidence review', budget: 500, hoursAuthorized: 6, start: d(-24), due: d(14), summary: 'Interpret half-sibling DNA matches, identify the likely shared parent, and prepare Marcus for respectful outreach.',
      onboarding: { agreement: true, retainer: true, intake: true, plan: true },
      objectives: [{ id: 'o1', text: 'Identify the shared biological parent behind two half-sibling matches', status: 'In progress' }, { id: 'o2', text: 'Plan how and whether to contact the half-siblings', status: 'Open' }],
      log: [L('l1', -20, 'Kendra T.', 'AncestryDNA', 'Reviewed match list, shared matches and cM values', 'AncestryDNA match list, Marcus Bellamy kit, viewed with permission', 'Positive', 1.5, 'Build match clusters'), L('l2', -12, 'R. Tolliver', 'Public family trees', 'Compared surnames and places in half-sibling trees', 'Online family trees, Ancestry (accessed this month)', 'Inconclusive', 2, 'Check 1980 Phoenix city directory')],
      deliverables: [DEL('d1', 'Match analysis and findings summary', 'Research report', 'In progress', 10), DEL('d2', 'Communication plan and outreach draft', 'Other', 'Not started', 14)],
      tasks: [T('t1', 'Phone Marcus before writing names down', 2), T('t2', 'Schedule communication prep session', 5)], portal: true },
    { id: 'p3', code: 'VILL-1', name: 'Villanueva family: Sonora to Yuma (4 generations)', contactId: 'c3', intakeId: 'in3', quoteId: 'q3', line: 'research', status: 'Active', stage: 'Report writing', budget: 1200, hoursAuthorized: 16, start: d(-68), due: d(30), summary: 'Document four generations of the Villanueva family from Sonora, Mexico, to Yuma, Arizona, for a family book.',
      onboarding: { agreement: true, retainer: true, intake: true, plan: true },
      objectives: [{ id: 'o1', text: 'Document the Villanueva line from Yuma back to Sonora', status: 'Resolved' }, { id: 'o2', text: 'Identify parents of María Acosta (b. 1898, Hermosillo)', status: 'In progress' }],
      log: [L('l1', -60, 'Juan Villanueva', 'FamilySearch', 'Sonora baptisms and marriages, Villanueva', 'México, Sonora, Registro Civil, 1860–1960, Hermosillo', 'Positive', 3, 'Search Acosta baptisms'), L('l2', -52, 'María Acosta', 'FamilySearch', 'Hermosillo baptisms 1895–1900', 'Iglesia Católica, Hermosillo, baptisms 1898', 'Positive', 2, 'Seek parents’ marriage'), L('l3', -40, 'Juan Villanueva', 'NARA via Ancestry', 'Arizona border crossing manifests 1910–1917', 'Arizona, Nogales, crossing records 1912', 'Positive', 2, 'Naturalization search'), L('l4', -28, 'Juan Villanueva', 'Yuma County Recorder (retrieval)', 'Marriage and naturalization index', 'Yuma Co., Arizona, marriage index', 'Positive', 3, 'Order certified copies'), L('l5', -12, 'Familia Acosta', 'Sonora Archive (email request)', 'Acosta civil registrations', 'Archivo General, Sonora, request ref. 4417', 'Inconclusive', 1.5, 'Await reply')],
      deliverables: [DEL('d1', 'Research report with citations', 'Research report', 'In progress', 20), DEL('d2', 'Pedigree chart and family group sheets', 'Pedigree chart', 'Ready for review', 12), DEL('d3', 'Timeline of Juan Villanueva', 'Timeline', 'Delivered', -10), DEL('d4', 'Record images (PDF)', 'Document copies', 'Delivered', -5)],
      tasks: [T('t1', 'Send book chapter outline to Teresa', 4), T('t2', 'Follow up on Sonora archive reply', 10)], portal: true },
    { id: 'p4', code: 'CALL-1', name: 'Calloway: Whitcomb line starter project', contactId: 'c4', intakeId: 'in4', quoteId: 'q4', line: 'research', status: 'Completed', stage: 'Delivered', budget: 690, hoursAuthorized: 10, start: d(-135), due: d(-95), summary: 'Identify the parents of Henry Whitcomb (b. abt 1880, Lancaster County, Pennsylvania).',
      onboarding: { agreement: true, retainer: true, intake: true, plan: true }, objectives: [{ id: 'o1', text: 'Identify parents of Henry Whitcomb', status: 'Resolved' }],
      log: [L('l1', -125, 'Henry Whitcomb', 'FamilySearch', '1880 and 1900 census, Lancaster County', '1900 U.S. census, Lancaster Co., Pennsylvania, Manheim Twp., ED 74, p. 4A', 'Positive', 3, ''), L('l2', -118, 'Henry Whitcomb', 'Lancaster County Archives', 'Orphans’ court and will index', 'Lancaster Co., Pennsylvania, will book 22, p. 91', 'Positive', 4, ''), L('l3', -108, 'Henry Whitcomb', 'Local church records', 'Baptism and burial register', 'St. John’s Lutheran, Manheim, baptisms 1880', 'Positive', 3, '')],
      deliverables: [DEL('d1', 'Research report with citations', 'Research report', 'Delivered', -98), DEL('d2', 'Pedigree chart', 'Pedigree chart', 'Delivered', -98)], tasks: [T('t1', 'Send final report', -99, true)], portal: true },
    { id: 'p5', code: 'MARC-1', name: 'Marchetti archive digitization & tree clean-up', contactId: 'c5', intakeId: 'in5', quoteId: 'q5', line: 'preservation', status: 'Active', stage: 'Intake & agreement', budget: 700, hoursAuthorized: 6, start: d(-26), due: d(40), summary: 'Digitize three boxes of photographs and papers, then clean up the Marchetti Ancestry tree with sources.',
      onboarding: { agreement: true, retainer: true, intake: false, plan: false }, objectives: [{ id: 'o1', text: 'Identify unlabeled photographs with help from relatives', status: 'Open' }, { id: 'o2', text: 'Merge duplicate profiles and attach sources', status: 'Open' }],
      log: [L('l1', -10, 'Box 1', 'Client materials', 'Scanned 112 photographs at 300 dpi', 'Marchetti Box 1, privately held by H. Marchetti', 'Positive', 2, 'Scan Box 2')],
      deliverables: [DEL('d1', 'Digitized archive (3 boxes)', 'Document copies', 'In progress', 20), DEL('d2', 'Tree clean-up report', 'Research report', 'Not started', 40)], tasks: [T('t1', 'Ask Helen to finish the questionnaire', 2), T('t2', 'Scan Box 2', 6)], portal: true },
  ]
  const leads: Lead[] = [
    { id: 'l1', contactId: 'c1', title: 'Lineage Project: Hargrove line', line: 'research', value: 1350, stage: 'Accepted', source: 'Referral', notes: 'Wants to find Walter Hargrove’s parents.', createdAt: d(-62), quoteId: 'q1' },
    { id: 'l2', contactId: 'c2', title: 'DNA surprise consultation', line: 'mediation', value: 500, stage: 'Accepted', source: 'Website', notes: 'Half-sibling matches on AncestryDNA.', createdAt: d(-45), quoteId: 'q2' },
    { id: 'l3', contactId: 'c3', title: '3–4 generation family tree', line: 'research', value: 1200, stage: 'Accepted', source: 'Facebook group', notes: 'Book for her mother’s 80th.', createdAt: d(-96), quoteId: 'q3' },
    { id: 'l4', contactId: 'c6', title: 'Birth-family records for brother', line: 'research', value: 1350, stage: 'Accepted', source: 'Website', notes: 'Quote accepted online. Ready to convert to a project.', createdAt: d(-14), quoteId: 'q6' },
    { id: 'l5', contactId: 'c7', title: 'Tree clean-up & source audit', line: 'tree', value: 450, stage: 'Quote sent', source: 'Website', notes: 'Messy Ancestry tree, about 300 people.', createdAt: d(-9), quoteId: 'q7' },
    { id: 'l6', contactId: 'c9', title: 'Research consultation', line: 'research', value: 85, stage: 'Consultation booked', source: 'Referral', notes: 'Consultation booked this week. Father’s family from Nigeria and Texas.', createdAt: d(-6), quoteId: 'q8' },
    { id: 'l7', contactId: 'c8', title: 'Website inquiry: cousin’s family history', line: 'research', value: 0, stage: 'New inquiry', source: 'Website', notes: 'My cousin started a tree and I would like help confirming our grandmother’s family.', createdAt: d(-2) },
    { id: 'l8', contactId: 'c10', title: 'Family tree setup', line: 'tree', value: 275, stage: 'Lost', source: 'Website', notes: 'Decided to wait until spring.', createdAt: d(-40) },
    { id: 'l9', contactId: 'c5', title: 'Archive digitization', line: 'preservation', value: 700, stage: 'Accepted', source: 'Referral', notes: '', createdAt: d(-30), quoteId: 'q5' },
    { id: 'l10', contactId: 'c4', title: 'Whitcomb line starter', line: 'research', value: 690, stage: 'Accepted', source: 'Website', notes: '', createdAt: d(-150), quoteId: 'q4' },
  ]
  const mkQ = (id: string, n: number, contactId: string, leadId: string, title: string, items: QItem[], status: Quote['status'], ago: number, hours: number, scope: string, dels: string[], dep = 50, extra: Partial<Quote> = {}): Quote => ({
    id, number: `Q-${1000 + n}`, contactId, leadId, title, items, discountPct: 0, depositPct: dep, validUntil: d(-ago + 30), scope, hoursAuthorized: hours, deliverables: dels, timeline: 'First findings within 3 weeks; final report in 6–8 weeks.', terms: DEFAULT_TERMS, notes: '', status, createdAt: d(-ago), sentAt: status === 'Draft' ? undefined : d(-ago + 1), ...extra,
  })
  const D1 = ['Written research report with citations', 'Pedigree chart', 'Family group sheets', 'Annotated research log', 'GEDCOM file']
  const quotes: Quote[] = [
    mkQ('q1', 1, 'c1', 'l1', 'Hargrove paternal line: Ohio origins', [qi('r-lineage')], 'Accepted', 58, 20, 'Identify the parents of Walter Hargrove and extend the line two generations (Ohio and Pennsylvania, 1800–1920).', D1, 50, { acceptedAt: d(-56), signedBy: 'Linda Hargrove', projectId: 'p1' }),
    mkQ('q2', 2, 'c2', 'l2', 'DNA discovery & communication preparation', [qi('m-dna'), qi('m-comm')], 'Accepted', 40, 6, 'Interpret half-sibling matches and prepare outreach.', ['Match analysis and findings summary', 'Communication plan'], 100, { acceptedAt: d(-38), signedBy: 'Marcus Bellamy', projectId: 'p2' }),
    mkQ('q3', 3, 'c3', 'l3', 'Villanueva family: Sonora to Yuma', [qi('r-tree34')], 'Accepted', 92, 16, 'Four generations of the Villanueva line, Sonora and Yuma, for a family book.', ['Written research report with citations', 'Pedigree chart', 'Family group sheets', 'Timeline'], 50, { acceptedAt: d(-90), signedBy: 'Teresa Villanueva', projectId: 'p3' }),
    mkQ('q4', 4, 'c4', 'l10', 'Calloway: Whitcomb line starter', [qi('r-starter')], 'Accepted', 148, 10, 'Identify the parents of Henry Whitcomb.', ['Written research report with citations', 'Pedigree chart'], 50, { acceptedAt: d(-145), signedBy: 'Owen Calloway', projectId: 'p4' }),
    mkQ('q5', 5, 'c5', 'l9', 'Marchetti archive digitization & tree clean-up', [qi('p-box', 3), qi('t-cleanup')], 'Accepted', 28, 6, 'Digitize three boxes and clean up the Ancestry tree.', ['Digitized archive', 'Tree clean-up report'], 50, { acceptedAt: d(-26), signedBy: 'Helen Marchetti', projectId: 'p5', discountPct: 5 }),
    mkQ('q6', 6, 'c6', 'l4', 'Birth-family records search', [qi('r-lineage')], 'Accepted', 10, 20, 'Search adoption, birth and court records for Gerald’s brother (California, 1950–1965).', D1, 50, { acceptedAt: d(-3), signedBy: 'Gerald Whitfield' }),
    mkQ('q7', 7, 'c7', 'l5', 'Tree clean-up & source audit', [qi('t-cleanup'), qi('t-coach')], 'Sent', 6, 3, 'Clean up the Brooks Ancestry tree and coach on attaching sources.', ['Conflict and duplicate report', 'Recommended next research steps'], 50),
    mkQ('q8', 8, 'c9', 'l6', 'Research consultation, Okafor family', [qi('r-consult')], 'Draft', 3, 1, 'One-hour consultation to set a research question and plan.', ['Written research plan']),
  ]
  quotes[3].items = [qi('r-starter')]
  const mkInv = (id: string, n: number, contactId: string, projectId: string | undefined, quoteId: string | undefined, label: string, price: number, status: Invoice['status'], ago: number, method?: string): Invoice => ({ id, number: `INV-${1000 + n}`, contactId, projectId, quoteId, label, items: [it('x' + id, label, 1, 'flat', price)], issue: d(-ago), due: d(-ago + 14), status, paidDate: status === 'Paid' ? d(-ago + 3) : undefined, method })
  const invoices: Invoice[] = [
    mkInv('i1', 1, 'c1', 'p1', 'q1', 'Retainer / deposit (50%): Hargrove paternal line', 675, 'Paid', 56, 'Card (Stripe)'),
    mkInv('i2', 2, 'c2', 'p2', 'q2', 'DNA discovery & communication preparation', 500, 'Paid', 38, 'ACH'),
    mkInv('i3', 3, 'c3', 'p3', 'q3', 'Retainer / deposit (50%): Villanueva family', 600, 'Paid', 90, 'Card (Stripe)'),
    mkInv('i4', 4, 'c3', 'p3', undefined, 'Balance, progress billing (research complete)', 600, 'Sent', 8),
    mkInv('i5', 5, 'c4', 'p4', 'q4', 'Whitcomb starter project, paid in full', 690, 'Paid', 140, 'Card (Square)'),
    mkInv('i6', 6, 'c5', 'p5', 'q5', 'Retainer / deposit (50%): Marchetti archive', 332.5, 'Sent', 26),
    mkInv('i7', 7, 'c1', 'p1', undefined, 'Interim billing: additional record retrieval (Perry County)', 240, 'Draft', 1),
  ]
  const act = (entity: Activity['entity'], entityId: string, ago: number, kind: Activity['kind'], text: string, by = 'Alice Coltharp Dean'): Activity => ({ id: Math.random().toString(36).slice(2, 10), entity, entityId, text, date: d(-ago), by, kind })
  const activity: Activity[] = [
    act('contact', 'c1', 1, 'call', 'Interim call: Walter appears in probate files as “Hargrave.” Linda will ask Aunt June about the spelling.'),
    act('contact', 'c1', 14, 'email', 'Sent obituary of Samuel Hargrave and asked about named survivors.'),
    act('contact', 'c1', 38, 'system', 'Family history questionnaire submitted: 19 people, 5 files. Question: “Who were the parents of Walter Hargrove”.', 'Linda Hargrove'),
    act('contact', 'c2', 3, 'call', 'Phoned Marcus to walk through the match clusters. He wants a letter draft before contacting anyone.'),
    act('contact', 'c2', 25, 'system', 'Family history questionnaire submitted: 7 people, 1 file.', 'Marcus Bellamy'),
    act('contact', 'c3', 5, 'email', 'Sent pedigree chart for review. Teresa loved the Sonora photos.'),
    act('contact', 'c3', 28, 'meeting', 'Video call: chapter structure for the family book.'),
    act('contact', 'c4', 98, 'email', 'Final report delivered. Owen may come back for his maternal line.'),
    act('contact', 'c5', 3, 'system', 'Helen uploaded 2 files: Marchetti_Box1_Photos_Scan01.jpg, Marchetti_Letter_1952.pdf.', 'Helen Marchetti'),
    act('contact', 'c6', 3, 'system', 'Quote Q-1006 accepted online and signed by Gerald Whitfield.', 'Gerald Whitfield'),
    act('contact', 'c7', 5, 'email', 'Quote Q-1007 sent.'),
    act('contact', 'c8', 2, 'email', 'Website inquiry: “My cousin started a tree and I would like help confirming our grandmother’s family.”', 'Website'),
    act('contact', 'c9', 5, 'call', 'Intro call. Consultation booked.'),
    act('lead', 'l5', 5, 'email', 'Quote Q-1007 sent to Nathan Brooks.'),
    act('project', 'p1', 6, 'note', 'Perry County deed index shows no match; trying adjoining township next.'),
    act('project', 'p3', 12, 'note', 'Sonora archive request sent; reply expected in 2–3 weeks.'),
    act('quote', 'q6', 3, 'system', 'Accepted online and signed by Gerald Whitfield.', 'Gerald Whitfield'),
    act('intake', 'in1', 38, 'system', 'Family history questionnaire submitted: 19 people, 5 files.', 'Linda Hargrove'),
  ]
  const wd = (n: number) => { let i = n; for (let k = 0; k < 14; k++, i += n >= 0 ? 1 : -1) { const dy = new Date(Date.now() + i * 864e5).getDay(); if (dy !== 0 && dy !== 6) return d(i) } return d(n) }
  const consultations = [
    { id: 'k1', contactId: 'c9', leadId: 'l6', type: 'Research planning consultation', date: wd(2), time: '10:00 AM', duration: 45, notes: 'Father’s family from Nigeria and Texas. First conversation.', status: 'Scheduled' as const, createdAt: d(-6) },
    { id: 'k2', contactId: 'c1', type: 'Research planning consultation', date: wd(8), time: '9:00 AM', duration: 45, notes: 'Interim findings call on the Hargrove line.', status: 'Scheduled' as const, createdAt: d(-3) },
    { id: 'k3', contactId: 'c4', type: 'Getting started consultation', date: d(-150), time: '11:00 AM', duration: 30, notes: 'Discussed the Whitcomb starter project. Quote followed.', status: 'Completed' as const, createdAt: d(-152) },
    { id: 'k4', contactId: 'c2', type: 'DNA discovery consultation', date: d(-40), time: '2:00 PM', duration: 60, notes: 'Reviewed half-sibling matches and a plan for outreach.', status: 'Completed' as const, createdAt: d(-44) },
    { id: 'k5', contactId: 'c10', type: 'Getting started consultation', date: d(-42), time: '9:00 AM', duration: 30, notes: 'Decided to wait until spring.', status: 'Canceled' as const, createdAt: d(-45) },
  ]
  return {
    v: 1, contacts, leads, quotes, invoices, projects, intakes, files, activity, reviews: SAMPLE_REVIEWS.map(r => ({ ...r })), consultations,
    backups: [{ id: 'b1', date: d(-1) + 'T02:00:00', target: 'Google Drive', sizeKb: 842, status: 'OK' }, { id: 'b2', date: d(-1) + 'T02:00:00', target: 'Dropbox', sizeKb: 842, status: 'OK' }],
    settings: {
      userName: BIZ.owner,
      business: { name: BIZ.name, owner: BIZ.owner, email: BIZ.email, phone: BIZ.phone, address: BIZ.city, hours: BIZ.hours, mapUrl: 'https://www.google.com/maps/search/?api=1&query=Blythe,+California+92225' },
      google: { ...DEFAULT_GOOGLE },
      catalog: CATALOG.map(p => ({ ...p })),
      quote: { prefix: 'Q-', validDays: 30, depositPct: 50, terms: DEFAULT_TERMS, hourly: 75 },
      invoice: { prefix: 'INV-', terms: 14, footer: 'Thank you for trusting Sister Family History with your family’s story.' },
      payments: { provider: 'Stripe', mode: 'Demo', publishableKey: 'pk_test_demo_sisterfamilyhistory', acceptCard: true, acceptAch: true, connected: true },
      portal: { enabled: true, showInvoices: true, showFiles: true, showTree: true },
      notify: { newInquiry: true, intakeSubmitted: true, quoteAccepted: true, invoicePaid: true },
      backup: {
        primary: { target: 'Google Drive', connected: true, path: '/Sister Family History/Backups', schedule: 'Daily', last: d(-1) + 'T02:00:00' },
        secondary: { target: 'Dropbox', connected: true, path: '/Apps/SisterFamilyHistory', schedule: 'Daily', last: d(-1) + 'T02:00:00' }, encrypt: true,
      },
    },
  }
}
export type { ResearchStage, LineSlug }
