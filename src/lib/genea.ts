import type { Intake, Person } from './types'
export const personName = (p?: Person) => p ? ([p.given, p.surname].filter(Boolean).join(' ') || '').trim() : ''
export const personFull = (p?: Person) => { const n = personName(p); return p?.maiden ? `${n} (née ${p.maiden})` : n }
export const yearOf = (s: string): number | undefined => { const m = (s || '').match(/(1[0-9]{3}|20[0-9]{2})/); return m ? +m[1] : undefined }
export const lifeSpan = (p?: Person) => { if (!p) return ''; const b = yearOf(p.birthDate), d = yearOf(p.deathDate); return b || d ? `${b ?? '?'}–${d ?? ''}` : '' }
export function slotLabel(n: number): string {
  if (n === 1) return 'Subject (you / the person being researched)'
  const gen = Math.floor(Math.log2(n)); const female = n % 2 === 1
  if (n === 2) return 'Father'; if (n === 3) return 'Mother'
  if (n === 4) return "Paternal grandfather (father's father)"; if (n === 5) return "Paternal grandmother (father's mother)"
  if (n === 6) return "Maternal grandfather (mother's father)"; if (n === 7) return "Maternal grandmother (mother's mother)"
  const parts = n.toString(2).slice(1).split('').map(b => b === '0' ? 'father' : 'mother')
  const path = parts.map((p, i) => i < parts.length - 1 ? p + "'s" : p).join(' ')
  const ord = gen === 3 ? 'Great-' : `${gen - 2}${gen - 2 === 2 ? 'nd' : gen - 2 === 3 ? 'rd' : 'th'} great-`
  return `${ord}${female ? 'grandmother' : 'grandfather'} (${path})`
}
export const shortSlot = (n: number) => n === 1 ? 'Subject' : n === 2 ? 'Father' : n === 3 ? 'Mother' : slotLabel(n).split(' (')[0]
export const bySlot = (i: Intake, n: number) => i.persons.find(p => p.slot === n)
export const filled = (p?: Person) => !!p && !!(personName(p) || p.maiden || p.birthDate || p.birthPlace || p.deathDate || p.notes)
export function personEvents(p: Person): { year?: number; when: string; text: string }[] {
  const e: { year?: number; when: string; text: string }[] = []
  if (p.birthDate || p.birthPlace) e.push({ year: yearOf(p.birthDate), when: p.birthDate, text: `Born${p.birthPlace ? ' in ' + p.birthPlace : ''}` })
  if (p.immigration) e.push({ year: yearOf(p.immigration), when: '', text: `Immigration: ${p.immigration}` })
  if (p.naturalization) e.push({ year: yearOf(p.naturalization), when: '', text: `Naturalization: ${p.naturalization}` })
  if (p.marriageDate || p.marriagePlace) e.push({ year: yearOf(p.marriageDate), when: p.marriageDate, text: `Married${p.spouseName ? ' ' + p.spouseName : ''}${p.marriagePlace ? ' in ' + p.marriagePlace : ''}` })
  if (p.military) e.push({ year: yearOf(p.military), when: '', text: `Military: ${p.military}` })
  if (p.occupation) e.push({ year: undefined, when: '', text: `Occupation: ${p.occupation}` })
  if (p.residences) e.push({ year: yearOf(p.residences), when: '', text: `Lived: ${p.residences}` })
  if (p.deathDate || p.deathPlace) e.push({ year: yearOf(p.deathDate), when: p.deathDate, text: `Died${p.deathPlace ? ' in ' + p.deathPlace : ''}` })
  if (p.burial) e.push({ year: yearOf(p.deathDate), when: '', text: `Buried: ${p.burial}` })
  return e.sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))
}
export function gedcom(i: Intake, title: string): string {
  const L: string[] = ['0 HEAD', '1 SOUR Sister Family History demo', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8', `1 SUBM @U1@`, '0 @U1@ SUBM', `1 NAME ${title}`]
  const ps = i.persons.filter(p => personName(p) || p.maiden)
  const id = (p: Person) => `@I${ps.indexOf(p) + 1}@`
  ps.forEach(p => {
    L.push(`0 ${id(p)} INDI`, `1 NAME ${p.given} /${p.surname || p.maiden}/`)
    if (p.sex) L.push(`1 SEX ${p.sex[0].toUpperCase()}`)
    if (p.birthDate || p.birthPlace) { L.push('1 BIRT'); if (p.birthDate) L.push(`2 DATE ${p.birthDate}`); if (p.birthPlace) L.push(`2 PLAC ${p.birthPlace}`) }
    if (p.deathDate || p.deathPlace) { L.push('1 DEAT'); if (p.deathDate) L.push(`2 DATE ${p.deathDate}`); if (p.deathPlace) L.push(`2 PLAC ${p.deathPlace}`) }
    if (p.burial) L.push('1 BURI', `2 PLAC ${p.burial}`)
    if (p.occupation) L.push(`1 OCCU ${p.occupation}`)
    if (p.religion) L.push(`1 RELI ${p.religion}`)
    if (p.notes) L.push(`1 NOTE ${p.notes.replace(/\n/g, ' ')}`)
  })
  let f = 0
  for (let n = 2; n <= 15; n += 2) {
    const fa = ps.find(p => p.slot === n), mo = ps.find(p => p.slot === n + 1), ch = ps.find(p => p.slot === n / 2)
    if ((fa || mo) && ch) {
      f++; L.push(`0 @F${f}@ FAM`); if (fa) L.push(`1 HUSB ${id(fa)}`); if (mo) L.push(`1 WIFE ${id(mo)}`); L.push(`1 CHIL ${id(ch)}`)
      const m = fa?.marriageDate || fa?.marriagePlace ? fa : mo; if (m && (m.marriageDate || m.marriagePlace)) { L.push('1 MARR'); if (m.marriageDate) L.push(`2 DATE ${m.marriageDate}`); if (m.marriagePlace) L.push(`2 PLAC ${m.marriagePlace}`) }
    }
  }
  L.push('0 TRLR'); return L.join('\n')
}
export function familyGroupSheet(i: Intake, fatherSlot: number): string {
  const f = bySlot(i, fatherSlot), m = bySlot(i, fatherSlot + 1), ch = bySlot(i, fatherSlot / 2)
  const row = (label: string, p?: Person) => p ? [`${label}: ${personFull(p) || '(name not yet known)'}`, `  Born: ${p.birthDate || '—'} ${p.birthPlace}`, `  Died: ${p.deathDate || '—'} ${p.deathPlace}`, `  Occupation: ${p.occupation || '—'}`].join('\n') : `${label}: —`
  return ['FAMILY GROUP SHEET', '', row('Husband', f), '', row('Wife', m), `Married: ${f?.marriageDate || m?.marriageDate || '—'} ${f?.marriagePlace || m?.marriagePlace || ''}`, '', 'Children:', ch ? `  1. ${personFull(ch)} b. ${ch.birthDate || '—'} ${ch.birthPlace}` : '  —'].join('\n')
}
