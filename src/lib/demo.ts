import { emptyPerson, type GoogleSettings, type Intake, type Person, type Review } from './types'

export const DEFAULT_GOOGLE: GoogleSettings = {
  placeId: '', profileUrl: '', connected: false, showOnSite: true, minStars: 4, showCount: 6,
}

export const CONSULT_TYPES = [
  { id: 'start', name: 'Getting started consultation', minutes: 30, price: 85, line: 'research' as const, desc: 'A first conversation about what you already know, what you hope to learn, and which project would fit.' },
  { id: 'plan', name: 'Research planning consultation', minutes: 45, price: 85, line: 'research' as const, desc: 'Walk through a research question, likely records, and a written plan before any project begins.' },
  { id: 'dna', name: 'DNA discovery consultation', minutes: 60, price: 175, line: 'mediation' as const, desc: 'Review unexpected matches together, separate what is certain from what is likely, and plan how to talk with family.' },
  { id: 'mediation', name: 'Family history mediation consultation', minutes: 60, price: 175, line: 'mediation' as const, desc: 'Prepare for a sensitive conversation that a record or DNA result has opened up.' },
]

export const SAMPLE_REVIEWS: Review[] = [
  { id: 'r1', author: 'Linda', rating: 5, date: '2026-11-18', fictional: true, text: 'Alice found records I had looked for years. The report was careful and easy to follow, and she explained every source.' },
  { id: 'r2', author: 'Marcus', rating: 5, date: '2026-10-21', fictional: true, text: 'I came in shaken by a DNA surprise. She helped me understand the matches and how to talk with my family without rushing anyone.' },
  { id: 'r3', author: 'Teresa', rating: 5, date: '2026-09-14', fictional: true, text: 'We wanted a family book for my mother’s birthday. Alice documented our line with citations and treated every name with respect.' },
  { id: 'r4', author: 'Owen', rating: 5, date: '2026-08-02', fictional: true, text: 'The starter project answered the question I had about my great-grandfather. Clear findings, and I know exactly what to do next.' },
  { id: 'r5', author: 'Helen', rating: 4, date: '2026-07-11', fictional: true, text: 'Digitizing a lifetime of photos took a little longer than I hoped, but the quality was excellent and the tree is finally in order.' },
  { id: 'r6', author: 'David', rating: 5, date: '2026-06-16', fictional: true, text: 'A one-hour consultation gave me a plan I could actually follow. Worth it even before any research began.' },
]

export const FAQ: { q: string; a: string }[] = [
  { q: 'How does a project start?', a: 'We begin with a conversation or a written quote. You share what you already know—even a name and a rough date is enough—and we agree on one clear research question, a budget of hours, and what you will receive when the work is done.' },
  { q: 'What if I only know a name?', a: 'That is a common starting point. Fill in the family history questionnaire with whatever you have, even guesses and family stories, and upload any photos or papers. Approximate dates such as “abt 1890” are welcome. Every field is optional.' },
  { q: 'How are fees set?', a: 'Well-defined work, such as a documented family tree, has a flat fee. Open-ended research is billed by the hour against a retainer paid up front. You approve the hours, and I tell you before we reach them. Sample prices are listed on the Services page; every project begins with a conversation.' },
  { q: 'How long does research take?', a: 'A short starter project is often four to eight weeks. Larger trees and record-retrieval work depend on the archives involved. Your quote will include a timeline, and you will hear from me at agreed checkpoints.' },
  { q: 'What will I receive?', a: 'A typical research project includes a written report with citations, a pedigree chart, family group sheets, a timeline, an annotated research log, and copies of the records found. DNA and mediation work includes a written plan for next conversations. Files are shared on your private client page.' },
  { q: 'Is my information kept private?', a: 'Yes. Your family information is used only to carry out the research you request. It is never sold or shared. Sensitive discoveries are handled with care and only discussed with the people you agree to include.' },
  { q: 'Do you work with DNA results?', a: 'Yes. A DNA discovery consultation looks at the matches with you, separates what is certain from what is likely, and plans whether and how to contact relatives. Research can then follow the paper trail those matches suggest.' },
  { q: 'Can I fill in the questionnaire before we talk?', a: 'Yes. The family history questionnaire is available any time, and your answers save automatically on your device. You can also book a consultation first and complete the form afterward.' },
]

function P(slot: number, given: string, surname: string, o: Partial<Person> = {}): Person {
  const sex = o.sex || (slot === 1 ? 'Female' : slot % 2 === 0 ? 'Male' : 'Female')
  return emptyPerson({
    id: 'sf' + slot, slot, role: slot === 1 ? 'subject' : 'ancestor',
    relation: slot === 1 ? 'Subject' : '', given, surname, sex, confidence: 'Documented (I have a record)',
    ...o,
  })
}

/** Fictional five-generation sample family for the public story section. */
export const SAMPLE_FAMILY: Intake = {
  id: 'sample-ellison', contactId: '', status: 'Submitted', step: 11,
  createdAt: '2026-01-01', updatedAt: '2026-01-01', submittedAt: '2026-01-01', answers: {},
  persons: [
    P(1, 'Clara Rose', 'Ellison', { birthDate: '12 Jun 1958', birthPlace: 'Springfield, Illinois', marriageDate: '8 Jun 1980', marriagePlace: 'Springfield, Illinois', spouseName: 'Robert Alan Hayes', occupation: 'School librarian', residences: 'Springfield, Illinois', notes: 'The starting person for this sample story. All names and dates in this tree are fictional and for demonstration only.' }),
    P(2, 'James Arthur', 'Ellison', { birthDate: '3 Mar 1928', birthPlace: 'Springfield, Illinois', deathDate: '19 Nov 2004', deathPlace: 'Springfield, Illinois', burial: 'Oak Ridge Cemetery, Springfield', marriageDate: '14 Jun 1952', marriagePlace: 'Springfield, Illinois', spouseName: 'Margaret Helen Walsh', occupation: 'Printer', military: 'U.S. Army, 1950–1952, Korea', residences: 'Springfield, Illinois' }),
    P(3, 'Margaret Helen', 'Walsh', { maiden: 'Walsh', birthDate: '22 Sep 1931', birthPlace: 'Chicago, Illinois', deathDate: '4 Feb 2016', deathPlace: 'Springfield, Illinois', burial: 'Oak Ridge Cemetery, Springfield', marriageDate: '14 Jun 1952', marriagePlace: 'Springfield, Illinois', spouseName: 'James Arthur Ellison', occupation: 'Nurse', religion: 'Catholic', residences: 'Chicago; Springfield, Illinois' }),
    P(4, 'Arthur Thomas', 'Ellison', { birthDate: '11 Oct 1898', birthPlace: 'Sangamon County, Illinois', deathDate: '2 Jul 1972', deathPlace: 'Springfield, Illinois', marriageDate: '18 Apr 1924', marriagePlace: 'Springfield, Illinois', spouseName: 'Rose Marie Keller', occupation: 'Farmer, later warehouse clerk' }),
    P(5, 'Rose Marie', 'Keller', { maiden: 'Keller', birthDate: '7 May 1901', birthPlace: 'Cincinnati, Ohio', deathDate: '16 Jan 1980', deathPlace: 'Springfield, Illinois', marriageDate: '18 Apr 1924', marriagePlace: 'Springfield, Illinois', spouseName: 'Arthur Thomas Ellison', occupation: 'Homemaker, church organist', religion: 'Lutheran' }),
    P(6, 'Patrick Francis', 'Walsh', { birthDate: '15 Aug 1899', birthPlace: 'County Mayo, Ireland', deathDate: '28 Dec 1968', deathPlace: 'Chicago, Illinois', marriageDate: '9 Jun 1927', marriagePlace: 'Chicago, Illinois', spouseName: 'Helen Agnes Byrne', occupation: 'Streetcar conductor, later CTA motorman', immigration: '1921, ship Caronia, arriving New York from Queenstown', naturalization: '1928, U.S. District Court, Chicago', religion: 'Catholic', residences: 'County Mayo; Chicago, Illinois' }),
    P(7, 'Helen Agnes', 'Byrne', { maiden: 'Byrne', birthDate: '30 Nov 1904', birthPlace: 'Chicago, Illinois', deathDate: '21 Aug 1989', deathPlace: 'Chicago, Illinois', marriageDate: '9 Jun 1927', marriagePlace: 'Chicago, Illinois', spouseName: 'Patrick Francis Walsh', occupation: 'Bookkeeper', religion: 'Catholic', residences: 'Chicago, Illinois' }),
    P(8, 'Thomas', 'Ellison', { birthDate: '14 Feb 1870', birthPlace: 'Sangamon County, Illinois', deathDate: '9 Apr 1941', deathPlace: 'Sangamon County, Illinois', marriageDate: 'abt 1894', spouseName: 'Mary Jane Pratt', occupation: 'Farmer' }),
    P(9, 'Mary Jane', 'Pratt', { maiden: 'Pratt', birthDate: '2 Jun 1874', birthPlace: 'Sangamon County, Illinois', deathDate: '11 Oct 1948', deathPlace: 'Springfield, Illinois', marriageDate: 'abt 1894', spouseName: 'Thomas Ellison' }),
    P(10, 'Johann “John”', 'Keller', { birthDate: '5 Dec 1872', birthPlace: 'Bavaria, Germany', deathDate: '3 Mar 1939', deathPlace: 'Cincinnati, Ohio', marriageDate: '12 Oct 1898', marriagePlace: 'Cincinnati, Ohio', spouseName: 'Anna Sophia Meyer', occupation: 'Cabinetmaker', immigration: '1888, arriving Baltimore', naturalization: '1896, Hamilton County, Ohio' }),
    P(11, 'Anna Sophia', 'Meyer', { maiden: 'Meyer', birthDate: '19 Jul 1876', birthPlace: 'Cincinnati, Ohio', deathDate: '27 Nov 1952', deathPlace: 'Cincinnati, Ohio', marriageDate: '12 Oct 1898', marriagePlace: 'Cincinnati, Ohio', spouseName: 'Johann Keller', religion: 'Lutheran' }),
    P(12, 'Michael', 'Walsh', { birthDate: 'abt 1868', birthPlace: 'County Mayo, Ireland', deathDate: '1930', deathPlace: 'County Mayo, Ireland', marriageDate: 'abt 1894', spouseName: 'Bridget Duffy', occupation: 'Small farmer', religion: 'Catholic' }),
    P(13, 'Bridget', 'Duffy', { maiden: 'Duffy', birthDate: 'abt 1871', birthPlace: 'County Mayo, Ireland', deathDate: '1944', deathPlace: 'County Mayo, Ireland', marriageDate: 'abt 1894', spouseName: 'Michael Walsh', religion: 'Catholic' }),
    P(14, 'Daniel', 'Byrne', { birthDate: '8 Mar 1875', birthPlace: 'Chicago, Illinois', deathDate: '16 Jun 1940', deathPlace: 'Chicago, Illinois', marriageDate: '21 Apr 1901', marriagePlace: 'Chicago, Illinois', spouseName: 'Catherine O’Neill', occupation: 'Teamster, later packing-house foreman' }),
    P(15, 'Catherine “Kate”', 'O’Neill', { maiden: 'O’Neill', birthDate: '17 Aug 1878', birthPlace: 'Chicago, Illinois', deathDate: '5 Jan 1955', deathPlace: 'Chicago, Illinois', marriageDate: '21 Apr 1901', marriagePlace: 'Chicago, Illinois', spouseName: 'Daniel Byrne', religion: 'Catholic' }),
    P(16, 'William', 'Ellison', { birthDate: '1844', birthPlace: 'Ohio', deathDate: '1912', deathPlace: 'Sangamon County, Illinois', occupation: 'Farmer' }),
    P(17, 'Sarah Ann', 'Cole', { maiden: 'Cole', birthDate: '1846', deathDate: '1919', birthPlace: 'Illinois' }),
    P(18, 'George', 'Pratt', { birthDate: '1848', deathDate: '1922', birthPlace: 'Illinois', occupation: 'Farmer' }),
    P(19, 'Harriet', 'Lane', { maiden: 'Lane', birthDate: '1850', deathDate: '1925', birthPlace: 'Illinois' }),
    P(20, 'Friedrich', 'Keller', { birthDate: '1840', deathDate: '1901', birthPlace: 'Bavaria, Germany', occupation: 'Joiner' }),
    P(21, 'Elisabeth', 'Huber', { maiden: 'Huber', birthDate: '1843', deathDate: '1910', birthPlace: 'Bavaria, Germany' }),
    P(22, 'Heinrich', 'Meyer', { birthDate: '1845', deathDate: '1915', birthPlace: 'Ohio', occupation: 'Brewer' }),
    P(23, 'Sophia', 'Brandt', { maiden: 'Brandt', birthDate: '1849', deathDate: '1920', birthPlace: 'Ohio' }),
    P(24, 'John', 'Walsh', { birthDate: 'abt 1835', deathDate: '1908', birthPlace: 'County Mayo, Ireland', occupation: 'Farmer' }),
    P(25, 'Mary', 'Gallagher', { maiden: 'Gallagher', birthDate: 'abt 1838', deathDate: '1912', birthPlace: 'County Mayo, Ireland' }),
    P(26, 'Patrick', 'Duffy', { birthDate: 'abt 1840', deathDate: '1911', birthPlace: 'County Mayo, Ireland' }),
    P(27, 'Margaret', 'Riley', { maiden: 'Riley', birthDate: 'abt 1844', deathDate: '1916', birthPlace: 'County Mayo, Ireland' }),
    P(28, 'Cornelius', 'Byrne', { birthDate: '1842', deathDate: '1905', birthPlace: 'County Cork, Ireland', immigration: '1866, arriving Boston', occupation: 'Laborer' }),
    P(29, 'Nora', 'Sullivan', { maiden: 'Sullivan', birthDate: '1846', deathDate: '1918', birthPlace: 'County Cork, Ireland', immigration: '1866' }),
    P(30, 'Francis', 'O’Neill', { birthDate: '1841', deathDate: '1909', birthPlace: 'County Tyrone, Ireland', immigration: '1863', occupation: 'Warehouse worker, Chicago' }),
    P(31, 'Mary', 'Flanagan', { maiden: 'Flanagan', birthDate: '1845', deathDate: '1921', birthPlace: 'Chicago, Illinois' }),
  ],
}

export const HOW_STEPS = [
  { t: 'Book a conversation', b: 'Choose a consultation type, or send a message. Tell me what you hope to learn. There is no obligation to begin a project.' },
  { t: 'Get a written quote', b: 'You receive a clear quote with scope, hours, fees and deliverables. Accept it online when you are ready.' },
  { t: 'Share what you know', b: 'A friendly questionnaire collects names, dates, stories, documents and photos. Every question is optional; approximate dates are fine.' },
  { t: 'Research, with updates', b: 'I work the plan, log every search (including the ones that find nothing), and check in at the points we agreed.' },
  { t: 'Receive your findings', b: 'A documented report with sources, charts, a timeline and next steps, shared on your private client page.' },
]
