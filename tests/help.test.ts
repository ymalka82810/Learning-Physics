import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics } from '../content/topics'
import { helpTitle, openSite, siteHelp, waitingSite, type SiteHelp } from '../src/help/help'
import { G, setG } from '../src/physics/dynamics'
import { roundKey, saveRound } from '../src/practice/round'
import { buildQuestion } from '../src/questions/engine'
import { hasSections, MAP_SEED, missions, practiceMission, sectionQuestion, sectionsIntro, stageSeed } from '../src/story/story'

const store = new Map<string, string>()
beforeAll(() => {
  vi.stubGlobal('sessionStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  })
})
beforeEach(() => store.clear())
afterEach(() => setG(10))

/** מה שהתלמיד רואה בשאלה */
const seen = ({ text, unit, answer, numbers, hint, solution }: ReturnType<typeof buildQuestion>) => ({ text, unit, answer, numbers, hint, solution })
/** כמו שזה חוזר מהמסד */
const sent = (q: SiteHelp) => JSON.parse(JSON.stringify(q)) as SiteHelp

describe('קישור עזרה פותח בדיוק את אותה שאלה', () => {
  it('בכל שלב ובכל סעיף במפה, גם אצל מי שבחר g אחר', () => {
    for (const mission of missions.filter((m) => m.sections))
      for (const seed of [MAP_SEED, stageSeed(mission, 1)])
        mission.sections!.parts.forEach((_, i) => {
          setG(9.81)
          const mine = sectionQuestion(mission, i, seed)
          const intro = sectionsIntro(mission, seed)
          const link = sent(siteHelp('story', mission.subtopicId, mine, i))
          setG(10)
          const theirs = openSite(link)!
          expect(seen(theirs.question)).toEqual(seen(mine))
          expect(theirs.intro).toBe(intro)
          expect(theirs.parts).toBe(mission.sections!.parts.length)
          expect(G).toBe(10)
        })
  })
  it('בכל שאלה בתרגול, עם סעיפים ובלעדיהם', () => {
    for (const subtopic of topics.flatMap((t) => t.subtopics))
      for (const template of subtopic.templates) {
        const mine = buildQuestion(template, 77)
        expect(seen(openSite(sent(siteHelp('single', subtopic.id, mine)))!.question)).toEqual(seen(mine))
        if (!hasSections(template.id)) continue
        const section = sectionQuestion(practiceMission(template.id), 0, 77)
        expect(seen(openSite(sent(siteHelp('practice', subtopic.id, section, 0)))!.question)).toEqual(seen(section))
      }
  })
  it('המספרים באים מההודעה, ולכן לא משתנים אם התבנית תשתנה', () => {
    const mission = missions.find((m) => m.sections)!
    const link = siteHelp('story', mission.subtopicId, sectionQuestion(mission, 0, stageSeed(mission, 1)), 0)
    expect(openSite({ ...link, seed: 12345 })!.question.numbers).toEqual(link.numbers)
  })
  it('שאלה שהוסרה, או הודעה עם נתונים לא תקינים, לא מפילה את המסך', () => {
    const mission = missions.find((m) => m.sections)!
    const link = siteHelp('story', mission.subtopicId, sectionQuestion(mission, 0), 0)
    expect(openSite({ ...link, templateId: 'gone' })).toBeNull()
    expect(openSite({ ...link, subtopicId: 'gone' })).toBeNull()
    expect(openSite({ ...link, part: 50 })).toBeNull()
    expect(openSite({ ...link, numbers: { a: 'x' as unknown as number } })).toBeNull()
    expect(openSite({ ...link, g: 3 })).toBeNull()
  })
  it('על הקישור כתוב הנושא והסעיף', () => {
    const mission = missions.find((m) => m.sections)!
    expect(helpTitle(siteHelp('story', mission.subtopicId, sectionQuestion(mission, 1), 1))).toMatch(/, סעיף ב׳$/)
    expect(helpTitle({ from: 'task', id: 'a', at: 0, g: 10 })).toBe('שאלה ממטלה')
  })
})

describe('הפתרון לא נפתח למי שהשאלה עוד מחכה לו', () => {
  const mission = missions.find((m) => (m.sections?.parts.length ?? 0) > 1)!
  const viewer = (progress = {}, more = {}) => ({ uid: 'u', profile: { progress, ...more }, day: '2026-12-24', story: true })
  const link = (seed: number, part = 0) => siteHelp('story', mission.subtopicId, sectionQuestion(mission, part, seed), part)
  const tried = (tries: number) => ({ [mission.subtopicId]: { tries: { [mission.templateId]: tries } } }) as never

  it('במפה: לפני הניסיון עם אותם מספרים מחכה, ואחריו לא', () => {
    expect(waitingSite(link(MAP_SEED), viewer())).toMatchObject({ where: 'בסיפור' })
    expect(waitingSite(link(MAP_SEED), viewer(tried(1)))).toBeNull()
    expect(waitingSite(link(stageSeed(mission, 1)), viewer(tried(1)))).not.toBeNull()
    expect(waitingSite(link(MAP_SEED), { ...viewer(), story: false })).toBeNull()
  })
  it('באמצע השלב מחכים רק הסעיפים שעוד לא נגמרו', () => {
    saveRound(`story/u/${mission.templateId}`, { outcomes: [{ won: true, points: 1 }], open: { templateId: mission.templateId, seed: MAP_SEED, run: 0, wrong: [], hint: false } })
    expect(waitingSite(link(MAP_SEED, 0), viewer(tried(1)))).toBeNull()
    expect(waitingSite(link(MAP_SEED, 1), viewer(tried(1)))).not.toBeNull()
  })
  it('בתרגול: רק מי שנמצא באמצע אותה שאלה', () => {
    const { subtopicId, templateId } = mission
    const { difficulty } = topics.flatMap((t) => t.subtopics).find((s) => s.id === subtopicId)!.templates.find((t) => t.id === templateId)!
    const q = siteHelp('practice', subtopicId, sectionQuestion(practiceMission(templateId), 0, 77), 0)
    expect(waitingSite(q, viewer())).toBeNull()
    saveRound(roundKey('u', subtopicId, difficulty), { outcomes: [], open: { templateId, seed: 77, sections: [], wrong: [], hint: false } })
    expect(waitingSite(q, viewer())).toEqual({ where: 'בתרגול', path: `practice/${subtopicId}/${difficulty}` })
  })
  it('בחזרה היומית: עד שעונים על השאלה', () => {
    const { subtopicId, templateId } = mission
    const q = { ...link(77), from: 'single' as const }
    const daily = (results: number[]) => ({ daily: { day: '2026-12-24', questions: [{ subtopicId, templateId, seed: 77 }], results } })
    expect(waitingSite(q, viewer({}, daily([])))).toMatchObject({ path: 'practice/daily' })
    expect(waitingSite(q, viewer({}, daily([2])))).toBeNull()
  })
})
