import { describe, expect, it } from 'vitest'
import { chapters } from '../content/story'
import { topics } from '../content/topics'
import { addResult } from '../src/practice/mastery'
import { buildQuestion } from '../src/questions/engine'
import { currentMission, finishedChapter, isOpen, missions, missionTemplate, starsAfter, starsOf } from '../src/story/story'

const subtopics = topics.flatMap((t) => t.subtopics)
const templates = subtopics.flatMap((s) => s.templates.map((t) => t.id))
const numbersIn = (text: string) => [...new Set(text.match(/\d+(\.\d+)?/g) ?? [])].sort()

describe('המפה', () => {
  it('כל תבנית היא שלב אחד, לפי הסדר, ובכל תת נושא כמה שלבים', () => {
    expect(missions.map((m) => m.templateId)).toEqual(templates)
    for (const s of subtopics) expect(missions.filter((m) => m.subtopicId === s.id).length).toBeGreaterThanOrEqual(3)
  })
  it('לכל פרק צבע ונוף משלו', () => {
    expect(new Set(chapters.map((c) => c.land)).size).toBe(chapters.length)
  })
  it('לכל שלב שם משלו', () => {
    expect(new Set(missions.map((m) => m.title)).size).toBe(missions.length)
  })
  it('בכל תת נושא יש משימה גדולה אחת, עם ניחוש ועלילה', () => {
    for (const s of subtopics) expect(missions.filter((m) => m.subtopicId === s.id && m.guess && m.text)).toHaveLength(1)
  })

  it.each(missions.map((m) => [m.templateId, m] as const))('%s: השלב נותן בדיוק את הנתונים של התבנית', (id, mission) => {
    const original = subtopics.find((s) => s.id === mission.subtopicId)!.templates.find((t) => t.id === id)!
    if (mission.guess) expect(mission.guess.options[mission.guess.right]).toBeDefined()
    for (let seed = 0; seed < 300; seed++) {
      const told = buildQuestion(missionTemplate(mission), seed)
      expect(numbersIn(told.text)).toEqual(numbersIn(buildQuestion(original, seed).text))
      expect(told.text).not.toMatch(/NaN|undefined|(^|[ ־])1 שניות/)
    }
  })
})

describe('התקדמות במפה', () => {
  const [first, second, third] = missions as [(typeof missions)[0], (typeof missions)[0], (typeof missions)[0]]
  const practiced = addResult(undefined, { correct: true, difficulty: 'easy', half: false })
  const passed = (list: typeof missions, stars = 1) => {
    const progress: Parameters<typeof currentMission>[0] = {}
    for (const m of list) {
      const old = progress[m.subtopicId] ?? practiced
      progress[m.subtopicId] = { ...old, stages: { ...old.stages, [m.templateId]: stars } }
    }
    return progress
  }

  it('תרגול לבדו לא מקדם במפה, וכוכב פותח את השלב הבא', () => {
    expect(currentMission({ [first.subtopicId]: practiced })).toBe(first)
    const progress = passed([first])
    expect(currentMission(progress)).toBe(second)
    expect([first, second, third].map((m) => isOpen(progress, m))).toEqual([true, true, false])
  })
  it('כשיש כוכב בכל שלב המפה גמורה', () => {
    expect(currentMission(passed(missions))).toBeNull()
  })
  it('מי שהתקדם כשהיה שלב אחד לתת נושא לא חוזר אחורה', () => {
    const old = { 'velocity-1': { ...practiced, stars: 2 }, 'velocity-2': { ...practiced, stars: 3 } }
    expect(currentMission(old)?.templateId).toBe('velocity-3-slope')
    expect(starsOf(old, first)).toBe(2)
    expect(starsOf({ 'velocity-1': { ...practiced, stars: 2, stages: { [first.templateId]: 3 } } }, first)).toBe(3)
  })
  it('פרק מסתיים פעם אחת, בכוכב הראשון של השלב האחרון שלו', () => {
    const { missions: list, title } = chapters[0]!
    const almost = passed(list.slice(0, -1))
    expect(finishedChapter({}, almost)).toBeNull()
    expect(finishedChapter(almost, passed(list))?.title).toBe(title)
    expect(finishedChapter(passed(list), passed(list, 3))).toBeNull()
  })
  it('שלושה כוכבים בלי עזרה, וכל עזרה מורידה אחד. הם לא יורדים', () => {
    const clean = { correct: true, hint: false, missed: false }
    expect(starsAfter(0, clean)).toBe(3)
    expect(starsAfter(0, { ...clean, hint: true })).toBe(2)
    expect(starsAfter(0, { ...clean, missed: true })).toBe(2)
    expect(starsAfter(0, { correct: true, hint: true, missed: true })).toBe(1)
    expect(starsAfter(3, { ...clean, hint: true })).toBe(3)
    expect(starsAfter(1, { ...clean, correct: false })).toBe(1)
  })
  it('תרגול שומר על הכוכבים', () => {
    const before = passed([first], 2)[first.subtopicId]
    expect(addResult(before, { correct: false, difficulty: 'easy', half: false }).stages).toEqual({ [first.templateId]: 2 })
  })
})
