import { expect, it, vi } from 'vitest'
import { topics } from '../content/topics'
import { missions, practiceMission, sectionQuestion } from '../src/story/story'
import { history } from '../src/practice/past'
vi.stubGlobal('localStorage', { getItem: () => null })
const nums = (s: string) => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(\.\d+)?/g) ?? []).map(Number)
const FREE = [0, 1, 2, 3, 3.6, 4, 5, 9.8, 9.81, 10, 60, 90, 100, 180, 360, 1000, 3600, 3.14]
function check(known: number[], steps: { text: string; math?: string }[]) {
  const k = [...FREE, ...known], bad: string[] = []
  for (const s of steps) {
    const parts = (s.math ?? '').split('=')
    k.push(...nums(s.text))
    const inner = parts.slice(0, -1).flatMap(nums)
    const miss = inner.filter((x) => !k.some((y) => Math.abs(x - y) < 1e-6))
    if (miss.length) bad.push(`[${miss}] ${s.math}`)
    k.push(...inner, ...nums(parts.at(-1)!))
  }
  return bad
}
/*
 * בפתרון לא מופיע מספר שלא כתוב בשאלה ולא חושב לפני כן. כאן רק אלה שנקראים מהגרף או מהמילים שבשאלה.
 */
const READ = new Set([
  'units-1-speed', 'units-1-trip', 'velocity-2-units', 'velocity-5-two-stages', 'velocity-6-tachograph', 'velocity-6-three',
  'velocity-6-ambulance', 'velocity-7-third', 'fall-3-stairs', 'newton-7-lost-cart', 'circle-4-full-ride',
])

it('אין בפתרון מספר שלא ברור מאיפה הוא בא', () => {
  const out: string[] = []
  for (const t of topics) for (const s of t.subtopics) for (const tpl of s.templates) {
        const m = missions.find((m) => m.templateId === tpl.id) ?? practiceMission(tpl.id)
    if (!m?.sections) continue
    for (let i = 0; i < m.sections.parts.length; i++) {
      const sq = sectionQuestion(m, i, 1)
      const past = history(m, i, 1)
      const known = nums([m.sections.intro(sq.numbers), sq.text, ...past.flatMap((p) => [...p.lines, ...p.results.map((r) => r.text + ' ' + (r.math ?? ''))])].join(' ; '))
      const b = check(known, sq.solution)
      if (b.length && !READ.has(tpl.id) && !tpl.id.endsWith('chain')) out.push(`${tpl.id} #${i}: ${b.join(' ;; ')}`)
    }
  }
  expect(out).toEqual([])
}, 60000)
