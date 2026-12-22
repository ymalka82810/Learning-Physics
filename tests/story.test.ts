import { describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { buildQuestion } from '../src/questions/engine'
import { addResult } from '../src/practice/mastery'
import { currentMission, finishedChapter, isOpen, missions, missionTemplate, starsAfter } from '../src/story/story'

const subtopics = topics.flatMap((t) => t.subtopics)
const numbersIn = (text: string) => [...new Set(text.match(/\d+(\.\d+)?/g) ?? [])].sort()

describe('הסיפור', () => {
  it('עובר על כל תת נושא פעם אחת, לפי הסדר', () => {
    expect(missions.map((m) => m.subtopicId)).toEqual(subtopics.map((s) => s.id))
  })

  it.each(missions.map((m) => [m.subtopicId, m] as const))('%s: המשימה נותנת בדיוק את הנתונים של התבנית', (id, mission) => {
    const original = subtopics.find((s) => s.id === id)!.templates.find((t) => t.id === mission.templateId)!
    expect(original).toBeDefined()
    expect(missionTemplate(mission, true).difficulty).toBe('hard')
    expect(mission.guess.options[mission.guess.right]).toBeDefined()
    for (let seed = 0; seed < 300; seed++) {
      const told = buildQuestion(missionTemplate(mission, false), seed)
      expect(numbersIn(told.text)).toEqual(numbersIn(buildQuestion(original, seed).text))
      expect(told.text).not.toMatch(/NaN|undefined|(^|[ ־])1 שניות/)
    }
  })
})

describe('התקדמות בסיפור', () => {
  const [first, second, third] = missions.map((m) => m.subtopicId) as [string, string, string]
  const practiced = addResult(undefined, { correct: true, difficulty: 'easy', half: false })

  it('תרגול לבדו לא מקדם את הסיפור, וכוכב פותח את המשימה הבאה', () => {
    expect(currentMission({ [first]: practiced })?.subtopicId).toBe(first)
    const progress = { [first]: { ...practiced, stars: 1 } }
    expect(currentMission(progress)?.subtopicId).toBe(second)
    expect([first, second, third].map((id) => isOpen(progress, id))).toEqual([true, true, false])
  })
  it('כשיש כוכב בכל משימה הסיפור גמור', () => {
    expect(currentMission(Object.fromEntries(missions.map((m) => [m.subtopicId, { ...practiced, stars: 1 }])))).toBeNull()
  })
  it('פרק מסתיים פעם אחת, בכוכב הראשון של המשימה האחרונה שלו', () => {
    const three = Object.fromEntries(missions.slice(0, 3).map((m) => [m.subtopicId, { ...practiced, stars: 1 }]))
    const four = { ...three, 'velocity-4': { ...practiced, stars: 1 } }
    expect(finishedChapter({}, three)).toBeNull()
    expect(finishedChapter(three, four)?.title).toContain('פרק 1')
    expect(finishedChapter(four, { ...four, 'velocity-4': { ...practiced, stars: 3 } })).toBeNull()
  })
  it('כוכבים: סיום, ניסיון ראשון בלי רמז, ואתגר. הם לא יורדים', () => {
    const story = { challenge: false, correct: true, half: false }
    expect(starsAfter(0, { ...story, half: true })).toBe(1)
    expect(starsAfter(0, story)).toBe(2)
    expect(starsAfter(2, { ...story, half: true })).toBe(2)
    expect(starsAfter(2, { challenge: true, correct: true, half: true })).toBe(3)
    expect(starsAfter(1, { ...story, correct: false })).toBe(1)
  })
  it('תרגול אחרי הסיפור שומר על הכוכבים', () => {
    expect(addResult({ ...practiced, stars: 2 }, { correct: false, difficulty: 'easy', half: false }).stars).toBe(2)
  })
})
