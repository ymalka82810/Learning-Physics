import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { Scene } from '../src/engine/scene'
import { buildQuestion, formatNumber } from '../src/questions/engine'
import { MAP_SEED, missions, practiceMission, sceneIsOpen, sectionQuestion } from '../src/story/story'
import { allUnderstanding } from '../src/understanding/subtopic'
import { BUS_LENGTH } from '../src/engine/vehicles'
import { extras } from '../content/extra'
import { topics } from '../content/topics'
import { skies } from '../content/sky'
import { SKIES } from '../src/engine/sky'
import { numbersIn, textOn, writtenOn } from './scene-text'

const allTemplates = topics.flatMap((t) => t.subtopics.flatMap((s) => s.templates))

describe('הציורים בשלבי המפה', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each(missions.map((m) => [m.templateId, m] as const))('%s: ציור בכל סעיף, בלי לגלות תשובה שעוד לא נמצאה', (_, mission) => {
    const { parts, intro } = mission.sections!
    const leaksWith = (seed: number) => {
      const leaks: string[] = []
      for (let i = 0; i < parts.length; i++) {
        const { scene, numbers } = sectionQuestion(mission, i, seed)
        expect(scene).toBeDefined()
        const shown = writtenOn(scene!, sceneIsOpen(mission, i) ? scene!.duration : scene!.revealUntil)
        const known = new Set([intro(numbers), ...parts.slice(0, i + 1).map((p) => p.ask(numbers))].flatMap(numbersIn))
        for (const found of parts.slice(0, i)) known.add(numbersIn(formatNumber(found.answer(numbers)))[0]!)
        parts.slice(i).forEach((later, j) => {
          const [answer] = numbersIn(formatNumber(later.answer(numbers)))
          if (shown.has(answer!) && !known.has(answer!)) leaks.push(`סעיף ${i + 1} מגלה את התשובה של סעיף ${i + j + 1}`)
        })
      }
      return leaks
    }
    // המספרים הקבועים נבחרו כך שאין גילוי בכלל
    expect(leaksWith(MAP_SEED)).toEqual([])
    // בחזרה, מד מהירות שרץ עובר לפעמים במקרה על התשובה. גילוי אמיתי חוזר ברוב המספרים
    const seeds = 20
    const times = new Map<string, number>()
    for (let seed = 1; seed <= seeds; seed++) for (const leak of leaksWith(seed)) times.set(leak, (times.get(leak) ?? 0) + 1)
    expect([...times].filter(([, count]) => count > seeds / 4)).toEqual([])
  })
})

describe('שאלה על שני גופים מראה את שניהם', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it('כדור מופל וכדור נזרק אופקית', () => {
    const scene = allUnderstanding.find((i) => i.id === 'intuition-bullet')!
    if (scene.kind !== 'choice') throw new Error('לא שאלת בחירה')
    expect(textOn(scene.scene!(), 3)).toEqual(expect.arrayContaining(['נזרק', 'הופל']))
  })

  it.each([
    ['units-1-speed', 'המכונית העוקפת'],
    ['units-1-trip', 'המשאית השנייה'],
  ])('%s: הגוף השני מופיע רק בסעיף שמדבר עליו', (id, name) => {
    const mission = missions.find((m) => m.templateId === id)!
    const written = (i: number) => textOn(sectionQuestion(mission, i).scene!, 1).join(' ')
    const last = mission.sections!.parts.length - 1
    expect(written(last)).toContain(name.split(' ')[1]!)
    expect(written(0)).not.toContain(name.split(' ')[1]!)
  })
})

describe('ההדגמה מתאימה למצב שהסעיף מתאר', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  const demo = (id: string, last: number) => {
    const mission = missions.find((m) => m.templateId === id)!
    return sectionQuestion(mission, mission.sections!.parts.length - 1 - last).scene!
  }

  it.each([
    ['newton-1-opposite', 'שני שכנים מושכים לאותו כיוון'],
    ['newton-1-three', 'שלושה דוחפים'],
    ['newton-2-push-and-lift', 'בלי העובד שנשען'],
    ['newton-5-up', 'מאיצה כלפי מטה'],
    ['newton-11-not-to-slide', 'דוחפים את המזוודה'],
    ['fall-3-aim', 'מגג גבוה פי 4'],
    ['velocity-7-ramp', 'ולידה משאית'],
  ])('%s: בסעיף האחרון ההדגמה משתנה יחד עם המצב', (id, label) => {
    expect(demo(id, 0).label).toContain(label)
    expect(demo(id, 1).label).not.toContain(label)
  })

  it('בסירות, לפני הזווית הישרה הכוחות מנוגדים', () => {
    expect(demo('newton-1-corner', 1).label).toContain('מערבה')
    expect(demo('newton-1-corner', 0).label).toContain('צפונה')
  })
})

describe('כשכתוב אוטובוס מצויר אוטובוס', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  /** רוחבי הצורות המעוגלות שבציור. גוף האוטובוס הוא היחיד ברוחב BUS_LENGTH */
  const widths = ({ draw, duration }: Scene) => {
    const seen: number[] = []
    const known: Record<string, unknown> = {
      roundRect: (_x: number, _y: number, width: number) => seen.push(width),
      measureText: () => ({ width: 10 }),
      createLinearGradient: () => ({ addColorStop() {} }),
    }
    const c = new Proxy({}, { get: (_, key) => known[String(key)] ?? (() => {}), set: () => true }) as CanvasRenderingContext2D
    draw(c, { w: 340, h: 200, t: duration / 2, skins: {} })
    return seen
  }

  it('בתרגול ובחזרה היומית, שבהם כתוב אוטובוס', () => {
    const template = allTemplates.find((t) => t.id === 'velocity-2-two-parts')!
    expect(widths(buildQuestion(template, 1).scene!)).toContain(BUS_LENGTH)
  })

  it('ובשלב במפה כתוב משאית, ולכן לא מצויר אוטובוס', () => {
    const mission = missions.find((m) => m.templateId === 'velocity-2-two-parts')!
    const { scene } = sectionQuestion(mission, 0)
    expect(scene!.label).toContain('משאית')
    expect(widths(scene!)).not.toContain(BUS_LENGTH)
  })

  it('במרדף בתרגול', () => {
    const { template } = extras.find((e) => e.template.id === 'velocity-7-chase')!
    expect(widths(buildQuestion(template, 1).scene!)).toContain(BUS_LENGTH)
  })
})

describe('מה שטס בשאלה מצויר, ולא אדם על צוק', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it.each([
    ['fall-3-plane', 'מטוס'],
    ['fall-3-impact', 'רחפן'],
  ])('%s', (id, what) => {
    const scene = sectionQuestion(missions.find((m) => m.templateId === id)!, 0).scene!
    expect(scene.label).toContain(what)
  })
})

describe('מזג האוויר של הסיפור', () => {
  beforeAll(() => {
    vi.stubGlobal('localStorage', { getItem: () => null })
  })

  it('כל שלב ברשימה קיים במפה', () => {
    expect(Object.keys(skies).filter((id) => !missions.some((m) => m.templateId === id))).toEqual([])
  })

  it('מכונית ועץ בסערה: הציור מצויר בלי שמיים בהירים, ובתרגול כאירוע רגיל הוא נשאר בהיר', () => {
    const colors = (mission: (typeof missions)[number]) => {
      const seen: string[] = []
      const c = new Proxy({}, {
        get: (_, key) => (key === 'createLinearGradient' ? () => ({ addColorStop: (_: number, color: string) => seen.push(color) }) : key === 'measureText' ? () => ({ width: 10 }) : () => {}),
        set: () => true,
      }) as CanvasRenderingContext2D
      sectionQuestion(mission, 0).scene!.draw(c, { w: 340, h: 200, t: 1, skins: {} })
      return seen
    }
    const story = missions.find((m) => m.templateId === 'velocity-5-overtake')!
    expect(colors(story)).toContain(SKIES.storm.top)
    expect(colors(practiceMission('velocity-5-overtake'))).not.toContain(SKIES.storm.top)
  })
})
