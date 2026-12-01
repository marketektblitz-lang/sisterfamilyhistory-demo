export type F = {
  k: string; label: string; type?: 'text' | 'long' | 'select' | 'checks' | 'yesno' | 'email' | 'tel' | 'url' | 'list' | 'files' | 'consent'
  opts?: string[]; ph?: string; help?: string; sub?: F[]; half?: boolean; addLabel?: string; fileLabel?: string
}
export type Step = { id: string; title: string; intro: string; kind?: 'fields' | 'subject' | 'paternal' | 'maternal' | 'family' | 'review'; fields?: F[] }

export const PERSON_FIELDS: { k: string; label: string; ph?: string; long?: boolean; half?: boolean; opts?: string[] }[] = [
  { k: 'given', label: 'Given / first names', ph: 'e.g. Mary Elizabeth', half: true },
  { k: 'surname', label: 'Surname (last name)', ph: 'Spelling variants welcome', half: true },
  { k: 'maiden', label: 'Maiden / birth name, if different', half: true },
  { k: 'aliases', label: 'Nicknames, aliases, other spellings', ph: 'e.g. Molly; Mollie; Schmidt/Smith', half: true },
  { k: 'sex', label: 'Sex', opts: ['', 'Female', 'Male', 'Unknown'], half: true },
  { k: 'confidence', label: 'How sure are you of this person’s details?', opts: ['', 'Documented (I have a record)', 'Family story / memory', 'Best guess'], half: true },
  { k: 'birthDate', label: 'Birth date', ph: 'Any form works: 14 Mar 1902, 1902, abt 1890', half: true },
  { k: 'birthPlace', label: 'Birth place', ph: 'Town, county, state, country', half: true },
  { k: 'marriageDate', label: 'Marriage date', ph: 'abt 1925 is fine', half: true },
  { k: 'marriagePlace', label: 'Marriage place', half: true },
  { k: 'spouseName', label: 'Spouse’s name', half: true },
  { k: 'religion', label: 'Religion / church', half: true },
  { k: 'deathDate', label: 'Death date', ph: 'Approximate is fine', half: true },
  { k: 'deathPlace', label: 'Death place', half: true },
  { k: 'burial', label: 'Burial: cemetery, town, plot', half: true },
  { k: 'occupation', label: 'Occupation(s)', ph: 'e.g. farmer, then railroad clerk', half: true },
  { k: 'military', label: 'Military service', ph: 'Branch, war, years, unit', half: true },
  { k: 'immigration', label: 'Immigration', ph: 'Year, ship/port, place they came from', half: true },
  { k: 'naturalization', label: 'Naturalization', ph: 'Year, court, place', half: true },
  { k: 'residences', label: 'Places lived', ph: 'e.g. Ohio 1900–1920; Needles, CA 1930', long: true },
  { k: 'notes', label: 'Anything else you know (stories, clues, sources)', long: true },
]

export const RECORD_TYPES = ['Birth, baptism or christening certificates', 'Marriage licenses or certificates', 'Death certificates', 'Obituaries and funeral cards', 'Family Bible pages', 'Letters, postcards or diaries', 'Photographs (including backs with writing)', 'Military papers or discharge records', 'Immigration, passenger or naturalization papers', 'Wills, probate or estate papers', 'Land deeds or tax records', 'Census pages', 'Church or cemetery records', 'Newspaper clippings', 'School records or yearbooks', 'Old family trees or handwritten notes', 'DNA match lists or screenshots']
export const DOC_TYPES = ['Certificate (birth, marriage, death)', 'Obituary / funeral card', 'Family Bible page', 'Photograph', 'Letter / diary', 'Military record', 'Immigration / naturalization', 'Will / probate / deed', 'Census / church record', 'DNA results or match list', 'Family tree / GEDCOM', 'Other']

export const STEPS: Step[] = [
  { id: 'goals', title: 'About you & your goals', intro: 'Tell us who you are and what you hope to learn. Everything here is optional: fill in what you know.', fields: [
    { k: 'client.name', label: 'Your name', half: true }, { k: 'client.email', label: 'Email', type: 'email', half: true },
    { k: 'client.phone', label: 'Phone', type: 'tel', half: true }, { k: 'client.city', label: 'City and state', half: true },
    { k: 'client.relation', label: 'Your relationship to the person being researched', type: 'select', opts: ['', 'It is me / my own line', 'Parent', 'Child or grandchild', 'Sibling', 'Cousin or other relative', 'Spouse or partner', 'Friend, executor or other'], half: true },
    { k: 'client.contactPref', label: 'Best way to reach you', type: 'select', opts: ['', 'Email', 'Phone call', 'Text message', 'Video call'], half: true },
    { k: 'goal.types', label: 'What would you like help with?', type: 'checks', opts: ['Find or extend my ancestors', 'Check or clean up my tree', 'Learn about one specific person', 'Understand DNA results', 'Find a birth family or unknown parent', 'Find living relatives', 'Locate records that are not online', 'Preserve photos and documents', 'Prepare for a lineage society application', 'Write a family book or report', 'Talk through a sensitive discovery'] },
    { k: 'goal.focus', label: 'Who should the research start with?', type: 'long', ph: 'Full name, birth surname, rough dates and place. One person works best.', help: 'A solid starting point (a name with a date and place) helps most, but “I only know a name” is fine.' },
    { k: 'goal.question', label: 'What one question would you most like answered?', type: 'long', ph: 'e.g. Who were the parents of my great-grandmother Anna, born about 1890 in Ohio?' },
    { k: 'goal.success', label: 'What would success look like? What will you do with the answer?', type: 'long' },
    { k: 'goal.geo', label: 'Places and time periods to focus on', ph: 'e.g. Ohio, 1850–1920', half: true }, { k: 'goal.exclude', label: 'Anything to leave out', ph: 'Lines or places not needed', half: true },
    { k: 'goal.referral', label: 'How did you hear about Sister Family History?', half: true },
    { k: 'goal.files', label: 'Documents or photos about your goals', type: 'files', fileLabel: 'About your goals', half: true },
  ] },
  { id: 'subject', title: 'The person you are researching', intro: 'Share what you know about the main person: yourself, a parent, or an ancestor. Approximate dates such as “abt 1890” are welcome. Leave blank anything you do not know.', kind: 'subject' },
  { id: 'paternal', title: 'Father’s side', intro: 'Your father, his parents and his grandparents. Add whatever you know; a first name and a rough date is useful.', kind: 'paternal' },
  { id: 'maternal', title: 'Mother’s side', intro: 'Your mother, her parents and her grandparents. Add whatever you know.', kind: 'maternal' },
  { id: 'family', title: 'Spouses, children & siblings', intro: 'Add the subject’s spouses, children and brothers and sisters. Each can have their own photos and documents.', kind: 'family' },
  { id: 'records', title: 'Records, documents & photos', intro: 'Tell us what you have at home, and upload scans or photos. Do not worry about sorting or judging what matters. Never send account passwords.', fields: [
    { k: 'rec.types', label: 'Which of these do you have or know about?', type: 'checks', opts: RECORD_TYPES },
    { k: 'rec.files', label: 'Upload documents and photos', type: 'files', fileLabel: 'Documents & photos', help: 'Photos, PDFs and scans are all fine. Tip: name files Last_First_DocType_Year, e.g. Dean_Mary_Birth_1902.pdf.' },
    { k: 'rec.bible', label: 'Is there a family Bible?', type: 'yesno' },
    { k: 'rec.bibleWho', label: 'Who has it now, and what years are written in it?', type: 'long', half: true },
    { k: 'rec.photos', label: 'Photographs: who is in them and where did they come from?', type: 'long', half: true },
    { k: 'rec.where', label: 'Other relatives who may have records or memories', type: 'long', ph: 'Names and how to reach them, if you are comfortable sharing' },
  ] },
  { id: 'stories', title: 'Family stories', intro: 'Stories are clues, not proof, and often point to the right place to search. Share what you have heard.', fields: [
    { k: 'story.list', label: 'Family stories', type: 'list', addLabel: 'Add a story', sub: [
      { k: 'who', label: 'Who told it?', half: true }, { k: 'about', label: 'Who is it about?', half: true },
      { k: 'text', label: 'The story', type: 'long' },
      { k: 'trust', label: 'How sure are you it is true?', type: 'select', opts: ['', 'Documented', 'Probably true', 'Not sure', 'Probably a legend'], half: true },
    ] },
    { k: 'story.origins', label: 'Where does your family believe it came from? (countries, ethnic or religious background)', type: 'long' },
    { k: 'story.names', label: 'Name changes or spelling changes in the family', type: 'long' },
    { k: 'story.files', label: 'Recordings, letters or written memories', type: 'files', fileLabel: 'Family stories' },
  ] },
  { id: 'dna', title: 'DNA testing', intro: 'If you or relatives have tested, tell us where. Never share a password; we will explain how to share results safely.', fields: [
    { k: 'dna.tested', label: 'Has anyone in the family taken a DNA test?', type: 'yesno' },
    { k: 'dna.companies', label: 'Which companies?', type: 'checks', opts: ['AncestryDNA', '23andMe', 'MyHeritage', 'FamilyTreeDNA', 'Living DNA', 'Other'] },
    { k: 'dna.taker', label: 'Who took the test, and is that person living?', half: true }, { k: 'dna.kit', label: 'Kit / test ID (not a password)', half: true },
    { k: 'dna.matches', label: 'Notable DNA matches', type: 'list', addLabel: 'Add a match', sub: [
      { k: 'name', label: 'Match name or kit ID', half: true }, { k: 'cm', label: 'Shared cM', ph: 'e.g. 412', half: true },
      { k: 'rel', label: 'Estimated relationship', half: true }, { k: 'tree', label: 'Link to their tree', type: 'url', half: true },
      { k: 'note', label: 'Notes (shared matches, surnames, places)', type: 'long' },
    ] },
    { k: 'dna.question', label: 'What do you hope DNA can answer?', type: 'long', ph: 'e.g. Identify a biological grandfather; confirm a family story' },
    { k: 'dna.share', label: 'Are you willing to share your results or invite us to view them?', type: 'select', opts: ['', 'Yes', 'Maybe, tell me more', 'No'], half: true },
    { k: 'dna.files', label: 'Match lists, screenshots or ethnicity reports', type: 'files', fileLabel: 'DNA results', half: true },
  ] },
  { id: 'prior', title: 'Prior research & trees', intro: 'What have you or others already found? It saves time and cost when we do not repeat it.', fields: [
    { k: 'prior.trees', label: 'Online trees and profiles', type: 'list', addLabel: 'Add a tree link', sub: [
      { k: 'site', label: 'Site', type: 'select', opts: ['', 'Ancestry', 'FamilySearch', 'MyHeritage', 'WikiTree', 'Geni', 'Find a Grave', 'Other'], half: true },
      { k: 'url', label: 'Link', type: 'url', half: true }, { k: 'note', label: 'Notes: whose tree, how reliable', type: 'long' },
    ] },
    { k: 'prior.who', label: 'Has anyone researched this before? (relatives, other genealogists, societies)', type: 'long' },
    { k: 'prior.found', label: 'What did that research find?', type: 'long' },
    { k: 'prior.searched', label: 'What have you already searched without success?', type: 'long', ph: 'Records, websites, places, spelling variations' },
    { k: 'prior.files', label: 'Earlier reports, charts or a GEDCOM file', type: 'files', fileLabel: 'Prior research' },
  ] },
  { id: 'questions', title: 'Research questions & brick walls', intro: 'Where are you stuck, and what would you like to receive at the end?', fields: [
    { k: 'q.walls', label: 'Brick walls', type: 'list', addLabel: 'Add a brick wall', sub: [
      { k: 'who', label: 'Ancestor', half: true }, { k: 'problem', label: 'What is the problem?', half: true },
      { k: 'tried', label: 'What have you tried?', type: 'long' },
    ] },
    { k: 'q.priority', label: 'If we can only do one thing, what should it be?', type: 'long' },
    { k: 'q.deliver', label: 'What would you like to receive?', type: 'checks', opts: ['Written research report with source citations', 'Pedigree chart', 'Family group sheets', 'Timeline for a person or couple', 'Annotated research log', 'Copies of documents found', 'GEDCOM file', 'Family history book or narrative'] },
    { k: 'q.audience', label: 'Who is this for?', type: 'select', opts: ['', 'Me', 'My family', 'A lineage or heritage society application', 'A legal, estate or heir matter', 'A book or publication'], half: true },
    { k: 'q.onsite', label: 'Interested in on-site record retrieval for records not online?', type: 'select', opts: ['', 'Yes', 'Maybe', 'No'], half: true },
  ] },
  { id: 'plan', title: 'Sensitive topics, budget, timeline & consent', intro: 'Family history can bring surprises. Tell us how to handle them, and what suits your budget and schedule.', fields: [
    { k: 'plan.sensitive', label: 'Please tell us if any of these apply', type: 'checks', opts: ['Adoption or unknown parentage', 'An unexpected DNA result', 'Estrangement or family conflict', 'Some relatives should not receive copies', 'Discuss certain findings by phone before writing them down', 'Legal, estate or heir context'] },
    { k: 'plan.sensitiveNote', label: 'Anything we should know to handle your research with care', type: 'long' },
    { k: 'plan.budget', label: 'Budget range', type: 'select', opts: ['', 'Under $500', '$500 – $1,000', '$1,000 – $2,500', '$2,500 – $5,000', 'Over $5,000', 'Not sure yet, advise me'], half: true },
    { k: 'plan.hours', label: 'Project size', type: 'select', opts: ['', 'Consultation first', '10 hours', '20 hours', '40 hours', 'Not sure: start with a phase one'], half: true },
    { k: 'plan.deadline', label: 'Timeline or occasion (reunion, birthday, application deadline)', half: true },
    { k: 'plan.rush', label: 'Do you need rush service?', type: 'yesno', half: true },
    { k: 'plan.consent', label: 'Consent', type: 'consent', opts: ['I authorize Sister Family History to research the people named here.', 'I understand records and results are not guaranteed, and that family stories are treated as clues.', 'I will not share account passwords, and I will share only information I am entitled to share about living people.', 'Sister Family History may keep my information and files confidential for this project.'] },
    { k: 'plan.signature', label: 'Type your name to sign', half: true },
  ] },
  { id: 'review', title: 'Review & submit', intro: 'Look over your answers. You can go back to any step. Your answers are saved on this device as you type.', kind: 'review' },
]
export const stepProgress = (answers: Record<string, any>, persons: { given: string; surname: string; birthDate: string }[]) => {
  const keys = STEPS.flatMap(s => s.fields || []).map(f => f.k)
  const done = keys.filter(k => { const v = answers[k]; return Array.isArray(v) ? v.length > 0 : !!v }).length
  const pp = Math.min(persons.filter(p => p.given || p.surname || p.birthDate).length, 8)
  return Math.round(((done + pp) / (keys.length + 8)) * 100)
}
