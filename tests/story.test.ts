import { describe, expect, it } from 'vitest'
import { chapters } from '../content/story'
import { extras } from '../content/extra'
import { mapNumbers } from '../content/map-numbers'
import { topics } from '../content/topics'
import { addResult, countTry } from '../src/practice/mastery'
import { buildQuestion } from '../src/questions/engine'
import { createRng } from '../src/questions/random'
import { worldOf, worldStages } from '../src/story/world'
import { mainMissions, stageNumber, coreMissions, ADDED_STAGES, MAP_SEED, stageSeed, applesNeeded, chapterGate, cloudedChapter, currentMission, finishedChapter, isOpen, missionQuestion, missions, missionTemplate, findings, practiceMission, sectionQuestion, sectionShare, sectionStars, starsAfter, starsOf } from '../src/story/story'

const subtopics = topics.flatMap((t) => t.subtopics)
// שאלות התרגול בלבד אינן במפה
const templates = subtopics.flatMap((s) => s.templates.map((t) => t.id)).filter((id) => !extras.some((e) => e.template.id === id))
const sectionsShown = (m: (typeof missions)[0], numbers: Record<string, number>) =>
  m.sections!.parts.map((_, i) => findings(m, numbers, i).map((f) => f.at))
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
      const told = missionQuestion(mission, seed)
      expect(numbersIn(told.text)).toEqual(numbersIn(buildQuestion({ ...original, numbers: () => told.numbers }, 1).text))
      expect(told.text).not.toMatch(/NaN|undefined|(^|[ ־])1 שניות/)
    }
  })
})

describe('תת־עולמות', () => {
  it('כל שלב בונוס נמצא בתת־עולם אחד, והדרך הראשית ממוספרת ברצף', () => {
    const inside = chapters.flatMap((c) => worldStages(c).map((m) => m.templateId))
    expect(inside).toEqual(missions.filter((m) => m.bonus).map((m) => m.templateId))
    for (const id of inside) expect(worldOf(id)).not.toBeNull()
    expect(worldOf(mainMissions[0]!.templateId)).toBeNull()
    expect(mainMissions.map(stageNumber)).toEqual(mainMissions.map((_, i) => i + 1))
  })
})

describe('מספרים קבועים במפה', () => {
  it('לכל שלב יש מספרים, ואין מספרים בלי שלב', () => {
    expect(Object.keys(mapNumbers).sort()).toEqual([...templates].sort())
  })
  it.each(missions.map((m) => [m.templateId, m] as const))('%s: אותם מספרים בכל הסעיפים, מתוך הטווח של התרגול', (id, mission) => {
    const fixed = mapNumbers[id]!
    mission.sections!.parts.forEach((_, i) => expect(sectionQuestion(mission, i).numbers).toEqual(fixed))
    const original = subtopics.find((s) => s.id === mission.subtopicId)!.templates.find((t) => t.id === id)!
    const same = (n: Record<string, number>) =>
      Object.keys(n).length === Object.keys(fixed).length && Object.keys(n).every((k) => n[k] === fixed[k])
    let found = false
    for (let seed = 0; seed < 50_000 && !found; seed++) found = same(original.numbers(createRng(seed)))
    expect(found).toBe(true)
  })
})

describe('מספרים בניסיון חוזר', () => {
  it('הניסיון הראשון קבוע, וכל חזרה מוגרלת, זהה לכולם ושונה מהקודמת', () => {
    for (const m of missions) {
      expect(stageSeed(m, 0)).toBe(MAP_SEED)
      let previous = missionQuestion(m, MAP_SEED).numbers
      const seen = [previous]
      for (let run = 1; run <= 8; run++) {
        const seed = stageSeed(m, run)
        const { numbers } = missionQuestion(m, seed)
        expect(numbers, `${m.templateId} ${run}`).not.toEqual(previous)
        // אף אחד משלושת הניסיונות הבאים לא חוזר למספרים שהפתרון שלהם כבר נראה
        if (run <= 3) expect(seen, `${m.templateId} ${run}`).not.toContainEqual(numbers)
        seen.push(numbers)
        m.sections!.parts.forEach((_, i) => expect(sectionQuestion(m, i, seed).numbers).toEqual(numbers))
        previous = numbers
      }
    }
    // ערך ידוע: שינוי בחישוב הזרע היה מחליף לכיתה את המספרים באמצע
    expect(stageSeed(missions[0]!, 1)).toBe(4286284337)
  })
  it('ניסיון נספר פעם אחת, ותשובות נוספות לא מוחקות אותו', () => {
    const first = countTry(undefined, 'x', 0)
    expect(first.tries).toEqual({ x: 1 })
    expect(countTry(first, 'x', 0).tries).toEqual({ x: 1 })
    expect(addResult(countTry(first, 'x', 1), { correct: false, difficulty: 'easy', half: false }).tries).toEqual({ x: 2 })
  })
})

describe('שלבים עם סעיפים', () => {
  const sectioned = missions.filter((m) => m.sections)

  it.each(sectioned.map((m) => [m.templateId, m] as const))('%s: כמה סעיפים, ולכל אחד תשובה תקינה', (_, mission) => {
    const count = mission.sections!.parts.length
    expect(count).toBeGreaterThanOrEqual(2)
    for (let seed = 0; seed < 300; seed++) for (let i = 0; i < count; i++) {
      const q = sectionQuestion(mission, i, seed)
      expect(Number.isFinite(q.answer) && q.answer > 0).toBe(true)
      // תשובה שאפשר להקליד: עד שתי ספרות אחרי הנקודה
      expect(Math.abs(q.answer * 100 - Math.round(q.answer * 100))).toBeLessThan(1e-6)
      expect([q.text, q.hint, ...q.solution.map((s) => s.text + (s.math ?? ''))].join()).not.toMatch(/NaN|undefined/)
    }
  }, 30_000) // 300 זרעים לכל סעיף: במחשב של GitHub זה עובר את 5 השניות

  it('תוצאה קודמת מוצגת רק בסעיף שהיא עוזרת בו', () => {
    for (const { templateId, sections } of sectioned) {
      const ids = sections!.parts.map((p) => p.id)
      expect(new Set(ids).size, templateId).toBe(ids.length)
      sections!.parts.forEach((p, i) => {
        for (const id of p.uses ?? []) expect(ids.slice(0, i), `${templateId} ${p.id}`).toContain(id)
      })
    }
    const trains = missions.find((m) => m.templateId === 'velocity-4-delay')!
    const { numbers } = sectionQuestion(trains, 0)
    expect(sectionsShown(trains, numbers)).toEqual([[], [0]])
  })
  it('סעיף הוא פשוט שאלה, בלי כותרת על הסוג שלו', () => {
    for (const { templateId } of sectioned)
      for (const m of [missions.find((x) => x.templateId === templateId)!, practiceMission(templateId)])
        m.sections!.parts.forEach((_, i) => expect(sectionQuestion(m, i).text, templateId).not.toMatch(/שאלה הפוכה|שאלה מהצד/))
  })

  it('תשובות ידועות', () => {
    const at = (id: string) => missions.find((m) => m.templateId === id)!
    const answers = (id: string) => {
      const mission = at(id)
      const n = buildQuestion(missionTemplate(mission), 1).numbers
      return { n, got: mission.sections!.parts.map((p) => p.answer(n)) }
    }
    const sign = answers('units-1-distance')
    const km = sign.n.km!
    expect(sign.got).toEqual([Math.round(km * 1000), (Math.round(km * 1000) - 600) / 1000])
    const fixed = { v: 20, a: 5, reaction: 1.5 }
    expect(at('velocity-7-reaction').sections!.parts.map((p) => p.answer(fixed))).toEqual([70, 100])
  })

  // נפתר ביד, במספרים הקבועים של המפה
  it.each([
    ['math-1-ladder', [4, 3]],
    ['math-1-ramp', [10, 8]],
    ['math-1-tree', [12, 20]],
    ['math-2-rope', [40, 30]],
    ['math-2-wind', [13, 130]],
    ['math-2-two', [75, 40, 85]],
    ['fall-4-components', [16, 12]],
    ['fall-4-peak', [1.6, 12.8]],
    ['fall-4-range', [3.6, 86.4]],
    ['fall-4-wall', [2, 12]],
    ['newton-14-force', [60, 120]],
    ['newton-14-constant', [30, 150]],
    ['newton-14-second', [250, 28]],
    ['newton-14-lift', [48, 24]],
    ['newton-15-board', [2, 7]],
    ['newton-15-hoist', [20, 5]],
    ['newton-15-mover', [0.8, 4, 8]],
    ['newton-15-climb', [5, 180, 2]],
    ['velocity-7-two-cars', [25, 10]],
    ['velocity-7-late-start', [8, 8, 8]],
  ])('%s: תשובות ידועות', (id, expected) => {
    const mission = missions.find((m) => m.templateId === id)!
    expected.forEach((answer, i) => expect(sectionQuestion(mission, i).answer).toBeCloseTo(answer, 6))
    expect(mission.sections!.parts).toHaveLength(expected.length)
  })

  it('צהוב, ירוק ואדום לפי החלק מהנקודות, והאדום רק על הכול', () => {
    expect([0, 0.2, 0.25, 0.5, 0.99, 1].map((share) => sectionStars('hard', share))).toEqual([0, 0, 1, 2, 2, 3])
    expect([0.25, 0.3, 0.6].map((share) => sectionStars('easy', share))).toEqual([0, 1, 2])
  })
  it('החלק שהושג לפי משקלי הסעיפים, וחצי אחרי עזרה', () => {
    const stage = missions.find((m) => m.templateId === 'velocity-7-reaction')!
    expect(sectionShare(stage, [1, 0])).toBeCloseTo(3 / 7)
    expect(sectionShare(stage, [0, 1])).toBeCloseTo(4 / 7)
    expect(sectionShare(stage, [0.5, 1])).toBeCloseTo(5.5 / 7)
    expect(sectionShare(stage, [1, 1])).toBe(1)
  })
})

describe('התקדמות במפה', () => {
  const [first, second, third] = missions as [(typeof missions)[0], (typeof missions)[0], (typeof missions)[0]]
  const at = (id: string) => missions.find((m) => m.templateId === id)!
  const practiced = addResult(undefined, { correct: true, difficulty: 'easy', half: false })
  const passed = (list: typeof missions, stars = 1) => {
    const progress: Parameters<typeof currentMission>[0] = {}
    for (const m of list) {
      const old = progress[m.subtopicId] ?? practiced
      progress[m.subtopicId] = { ...old, stages: { ...old.stages, [m.templateId]: stars } }
    }
    return progress
  }

  it('העננים מכסים את הפרק שאחרי זה שנמצאים בו, ונסוגים כשנכנסים אליו', () => {
    const [one, two] = chapters as [(typeof chapters)[0], (typeof chapters)[0]]
    expect(cloudedChapter({})).toBe(1)
    // כל הפרק הראשון עם תפוח אחד: הפרק השני עוד נעול
    expect(cloudedChapter(passed(one.missions))).toBe(1)
    expect(cloudedChapter(passed(one.missions, 2))).toBe(2)
    expect(cloudedChapter(passed([...one.missions, ...two.missions], 2))).toBe(chapters.length > 3 ? 3 : null)
    expect(cloudedChapter(passed(missions))).toBeNull()
  })
  it('תרגול לבדו לא מקדם במפה, ותפוח פותח את השלב הבא', () => {
    expect(currentMission({ [first.subtopicId]: practiced })).toBe(first)
    const progress = passed([first])
    expect(currentMission(progress)).toBe(second)
    expect([first, second, third].map((m) => isOpen(progress, m))).toEqual([true, true, false])
  })
  it('כשיש תפוח בכל שלב המפה גמורה', () => {
    expect(currentMission(passed(missions))).toBeNull()
  })
  it('מי שהתקדם כשהיה שלב אחד לתת נושא לא חוזר אחורה', () => {
    const old = { 'velocity-1': { ...practiced, stars: 2 }, 'velocity-2': { ...practiced, stars: 3 } }
    expect(currentMission(old)?.templateId).toBe('velocity-3-slope')
    const path = at('velocity-1-path')
    expect(starsOf(old, path)).toBe(2)
    expect(starsOf({ 'velocity-1': { ...practiced, stars: 2, stages: { [path.templateId]: 3 } } }, path)).toBe(3)
  })
  it('שלב שנוסף מאחורי מי שכבר עבר אותו פתוח ולא חוסם', () => {
    const before = missions.filter((m) => !/^(units|fall)-/.test(m.subtopicId))
    const reached = before.indexOf(at('newton-2-count'))
    const progress = passed(before.slice(0, reached))
    expect(currentMission(progress)).toBe(at('newton-2-count'))
    for (const id of ['units-1-distance', 'units-1-trip', 'fall-1-speed', 'fall-3-impact']) expect(isOpen(progress, at(id))).toBe(true)
  })
  it('שלב חדש שעוד לפנים נשאר חלק מהדרך', () => {
    const upToFalls = missions.slice(0, missions.indexOf(at('fall-1-speed')))
    expect(currentMission(passed(upToFalls))).toBe(at('fall-1-speed'))
    expect(isOpen(passed(upToFalls), at('fall-2-top'))).toBe(false)
  })
  it('שלבי בונוס לא חוסמים, ולא נדרשים לפרק הבא', () => {
    const bonus = missions.filter((m) => m.bonus)
    expect(bonus.length).toBeGreaterThan(0)
    // בונוס הוא שלב בודד שנוסף, או שלב של כלי מתמטי, שהוא רשות כולו
    expect(bonus.every((m) => ADDED_STAGES.has(m.templateId) || m.subtopicId.startsWith('math-'))).toBe(true)
    for (const b of bonus) {
      const before = missions.slice(0, missions.indexOf(b)).filter((m) => !m.bonus)
      const progress = passed(before)
      expect(isOpen(progress, b)).toBe(true)
      expect(currentMission(progress)?.bonus).toBeFalsy()
      expect(isOpen({}, b)).toBe(false)
    }
  })
  it('מי שסיים את כל המפה הקודמת לא נשלח אחורה ולא מאבד תפוחים', () => {
    const old = missions.filter((m) => !ADDED_STAGES.has(m.templateId))
    const progress = passed(old)
    expect(currentMission(progress)).toBeNull()
    for (const m of missions) expect(isOpen(progress, m), m.templateId).toBe(true)
    for (const c of chapters) expect(chapterGate(progress, c)).toBeNull()
  })
  it('פרק חדש נפתח רק עם מספיק תפוחים בפרק שלפניו', () => {
    const [one, two] = chapters as [(typeof chapters)[0], (typeof chapters)[0]]
    const low = passed(one.missions)
    expect(chapterGate(low, two)).toBe(one)
    expect(isOpen(low, two.missions[0]!)).toBe(false)
    expect(currentMission(low)).toBe(one.missions[0])
    const enough = passed(one.missions, 2)
    expect(applesNeeded(one)).toBe(coreMissions(one).length * 2)
    expect(chapterGate(enough, two)).toBeNull()
    expect(currentMission(enough)).toBe(two.missions[0])
  })
  it('מי שכבר התחיל את הפרק הבא לא ננעל', () => {
    const [one, two] = chapters as [(typeof chapters)[0], (typeof chapters)[0]]
    const progress = passed([...one.missions, two.missions[0]!])
    expect(chapterGate(progress, two)).toBeNull()
    expect(currentMission(progress)).toBe(two.missions[1])
  })
  it('פרק מסתיים פעם אחת, כשיש מספיק תפוחים לפרק הבא', () => {
    const { missions: list, title } = chapters[0]!
    expect(finishedChapter(passed(list), passed(list, 2))?.title).toBe(title)
    const almost = passed(list.slice(0, -1), 2)
    expect(finishedChapter({}, almost)).toBeNull()
    expect(finishedChapter(almost, passed(list, 2))?.title).toBe(title)
    expect(finishedChapter(passed(list, 2), passed(list, 3))).toBeNull()
  })
  it('שלושה תפוחים בלי עזרה, וכל עזרה מורידה אחד. הם לא יורדים', () => {
    const clean = { correct: true, hint: false, missed: false }
    expect(starsAfter(0, clean)).toBe(3)
    expect(starsAfter(0, { ...clean, hint: true })).toBe(2)
    expect(starsAfter(0, { ...clean, missed: true })).toBe(2)
    expect(starsAfter(0, { correct: true, hint: true, missed: true })).toBe(1)
    expect(starsAfter(3, { ...clean, hint: true })).toBe(3)
    expect(starsAfter(1, { ...clean, correct: false })).toBe(1)
  })
  it('תרגול שומר על התפוחים', () => {
    const before = passed([first], 2)[first.subtopicId]
    expect(addResult(before, { correct: false, difficulty: 'easy', half: false }).stages).toEqual({ [first.templateId]: 2 })
  })
})
