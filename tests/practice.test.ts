import { beforeAll, describe, expect, it, vi } from 'vitest'
import { practiceEvents } from '../content/practice-events'
import { mapNumbers } from '../content/map-numbers'
import { topics } from '../content/topics'
import { addResult } from '../src/practice/mastery'
import { isWin } from '../src/practice/round'
import { checkAnswer, formatNumber } from '../src/questions/engine'
import { findings, missions, practiceMission, sceneIsOpen, sectionQuestion, sectionsIntro } from '../src/story/story'
import { numbersIn, writtenOn } from './scene-text'

const templates = topics.flatMap((t) => t.subtopics).flatMap((s) => s.templates)
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1)

describe('שאלות התרגול, עם סעיפים כמו בסיפור', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each(templates.map((t) => [t.id, t] as const))('%s: כל הסעיפים תקינים גם עם מספרים מוגרלים', (id, source) => {
    const mission = practiceMission(id)
    const { parts } = mission.sections!
    expect(parts.length).toBeGreaterThanOrEqual(2)
    const problems = new Set<string>()
    // מספר על הציר יכול להיות שווה לתשובה במקרה. גילוי אמיתי חוזר כמעט בכל זרע
    const leaks: Record<string, number> = {}
    for (const seed of SEEDS) {
      const questions = parts.map((_, i) => sectionQuestion(mission, i, seed))
      const intro = sectionsIntro(mission, seed)
      questions.forEach((q, i) => {
        const where = `סעיף ${i + 1}, זרע ${seed}`
        expect(q.scene, where).toBeDefined()
        expect(q.numbers).toEqual(questions[0]!.numbers)
        expect(q.difficulty).toBe(source.difficulty)
        // בשאלה מתגלגלת בוחרים כיוון חיובי, ולכן מהירות או תאוצה יכולות להיות שליליות. תשובה במילים היא מספר האפשרות
        const choosing = mission.chain && (q.judge && q.choices ? q.answer >= 0 : q.answer !== 0)
        if (!(Number.isFinite(q.answer) && (q.answer > 0 || choosing))) problems.add(`${where}: תשובה ${q.answer}`)
        // תשובה שאפשר להקליד: עד שתי ספרות אחרי הנקודה
        if (Math.abs(q.answer * 100 - Math.round(q.answer * 100)) > 1e-6) problems.add(`${where}: תשובה ארוכה ${q.answer}`)
        const wordy = q.solution.at(-1)!.text.startsWith('התשובה הנכונה')
        if (!wordy && !q.solution.at(-1)!.math!.includes(formatNumber(q.answer))) problems.add(`${where}: הפתרון לא מגיע לתשובה`)
        for (const m of q.mistakes) expect(checkAnswer(q, m.value).correct).toBe(false)
        const text = [intro, q.text, q.hint, ...q.solution.flatMap((s) => [s.text, s.math ?? '']), ...findings(mission, q.numbers, i).flatMap((f) => [f.text, f.math ?? ''])].join(' ')
        if (/NaN|undefined|Infinity|\d{4}|(^|[ ־])1 שניות/.test(text)) problems.add(`${where}: ${text}`)

        const shown = writtenOn(q.scene!, sceneIsOpen(mission, i) ? q.scene!.duration : q.scene!.revealUntil)
        const known = new Set([intro, ...questions.slice(0, i + 1).map((p) => p.text)].flatMap(numbersIn))
        for (const past of questions.slice(0, i)) known.add(numbersIn(formatNumber(past.answer))[0]!)
        questions.slice(i).forEach((later, j) => {
          const answer = numbersIn(formatNumber(later.answer))[0]!
          if (shown.has(answer) && !known.has(answer)) {
            const leak = `בסעיף ${i + 1} הציור מגלה את סעיף ${i + j + 1}`
            leaks[leak] = (leaks[leak] ?? 0) + 1
          }
        })
      })
    }
    expect([...problems].slice(0, 6)).toEqual([])
    expect(Object.entries(leaks).filter(([, times]) => times > SEEDS.length / 5)).toEqual([])
  })

  it('הניסוח של התרגול נותן בדיוק את הנתונים של הסיפור', () => {
    const sorted = (text: string) => [...new Set(numbersIn(text))].sort()
    for (const [id, event] of Object.entries(practiceEvents)) {
      const story = missions.find((m) => m.templateId === id)!.sections!
      const n = mapNumbers[id]!
      expect(sorted(event.intro(n)), id).toEqual(sorted(story.intro(n)))
      for (const [part, own] of Object.entries(event.parts ?? {})) expect(sorted(own.ask(n)), `${id} ${part}`).toEqual(sorted(story.parts.find((p) => p.id === part)!.ask(n)))
    }
  })
  it('בתרגול אין עלילה: לא כפר, לא צוות ולא שיירה', () => {
    for (const { id } of templates) {
      const mission = practiceMission(id)
      const text = [sectionsIntro(mission, 1), ...mission.sections!.parts.map((_, i) => sectionQuestion(mission, i, 1).text)].join(' ')
      expect(text, id).not.toMatch(/המוקד|הצוות|השיירה|פגשתם את השכן|סערה|המכשיר/)
    }
  })
})

describe('נקודות על שאלה עם סעיפים בתרגול', () => {
  const practice = (share: number) => addResult(undefined, { correct: isWin(share), difficulty: 'hard', half: share < 1, share })
  it('לפי החלק שנפתר, גם כשרוב השאלה לא נפתר', () => {
    expect([0, 0.25, 0.5, 1].map((share) => practice(share).practice?.hard ?? 0)).toEqual([0, 0.5, 1, 2])
  })
  it('ניצחון מחצי השאלה ומעלה', () => {
    expect([0.49, 0.5, 1].map((share) => practice(share).correct)).toEqual([0, 1, 1])
  })
})
