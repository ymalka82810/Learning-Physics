import { beforeAll, describe, expect, it, vi } from 'vitest'
import { extras } from '../content/extra'
import { grounds } from '../content/ground'
import { topics } from '../content/topics'
import { groundNow, groundIn } from '../src/engine/ground'
import type { Scene } from '../src/engine/scene'
import { buildQuestion } from '../src/questions/engine'
import { missions, practiceMission, sectionQuestion, sectionsIntro } from '../src/story/story'
import { textOn } from './scene-text'

/*
 * מה שהטקסט אומר רואים בהדגמה: כל כוח שכתוב, חיכוך, והקרקע שעליה עומדים.
 */

const FORCE = /(\d[\d.,]*)(?:\s|⁩|⁦)*(?:N(?![A-Za-z])|ניוטון)(?! יותר)/g
const forcesIn = (text: string) => [...text.replaceAll(',', '').replace(/(?<=הכוח של )[^A-Za-z]*N[^ ]*(?= (?:מפסיק|הפסיק))/g, '').matchAll(FORCE)].map((m) => m[1]!)
/** כל מה שכתוב על הציור, בלי הפסיקים של האלפים */
const drawn = (scene: Scene) => {
  const seen: string[] = []
  const write = (text: string) => seen.push(text)
  const known: Record<string, unknown> = { strokeText: write, fillText: write, measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }) }
  const c = new Proxy({}, { get: (_, key) => known[String(key)] ?? (() => {}), set: () => true }) as CanvasRenderingContext2D
  for (let i = 0; i <= 60; i++) scene.draw(c, { w: 340, h: 200, t: (scene.duration * i) / 60, skins: {} })
  return seen.join(' | ').replaceAll(',', '')
}

const templates = [...topics.flatMap((t) => t.subtopics.flatMap((s) => s.templates)), ...extras.map((e) => e.template)]
const sectioned = [...new Set([...missions.filter((m) => m.sections).map((m) => m.templateId), ...extras.map((e) => e.mission.templateId)])]

beforeAll(() => {
  vi.stubGlobal('localStorage', { getItem: () => null })
})

describe('כל כוח שכתוב בשאלה מצויר', () => {
  it('בשאלה שמוצגת שלמה', () => {
    const missing = templates.flatMap((t) => {
      const { text, scene } = buildQuestion(t, 1)
      if (!scene || scene.graph) return []
      const on = drawn(scene)
      const lost = forcesIn(text).filter((value) => !on.includes(value))
      return lost.length ? [`${t.id}: ${lost.join(', ')} | ${on}`] : []
    })
    expect(missing).toEqual([])
  })

  it('בסעיפים, בסיפור ובתרגול', () => {
    const missing = sectioned.flatMap((id) => [missions.find((m) => m.templateId === id), practiceMission(id)].flatMap((mission) => {
      if (!mission?.sections) return []
      return mission.sections.parts.flatMap((_, i) => {
        const { text, scene } = sectionQuestion(mission, i, 1)
        if (!scene || scene.graph) return []
        const on = drawn(scene)
        const lost = forcesIn(text).filter((value) => !on.includes(value))
        return lost.length ? [`${id}#${i}: ${lost.join(', ')} | ${text.replaceAll('\n', ' ')} | ${on}`] : []
      })
    }))
    expect([...new Set(missing)]).toEqual([])
  })
})

/** על איזו קרקע מצויר */
function groundOf(scene: Scene) {
  let found = groundNow()
  const spy: Scene['draw'] = (c, view) => {
    const proxy = new Proxy(c, { get: (target, key) => ((found = groundNow() ?? found), Reflect.get(target, key)), set: () => true })
    scene.draw(proxy, view)
  }
  textOn({ ...scene, draw: spy }, scene.duration)
  return found
}

describe('קרח, שלג ובוץ שכתובים בשאלה נראים', () => {
  it('כל שאלה שכתובים בה קרח, שלג או בוץ רשומה ב־content/ground.ts', () => {
    const unlisted = [
      ...templates.filter((t) => groundIn(buildQuestion(t, 1).text)).map((t) => t.id),
      ...sectioned.filter((id) => {
        const mission = missions.find((m) => m.templateId === id) ?? practiceMission(id)
        return groundIn(sectionsIntro(mission) + mission.sections!.parts.map((_, i) => sectionQuestion(mission, i).text).join(' '))
      }),
    ].filter((id) => !grounds[id])
    expect([...new Set(unlisted)]).toEqual([])
  })

  it('רשימה לפי סעיפים היא באורך הסעיפים, ומצוירת לפיה', () => {
    for (const [id, ground] of Object.entries(grounds)) {
      const mission = missions.find((m) => m.templateId === id)
      if (!mission?.sections) continue
      if (Array.isArray(ground)) expect(ground, id).toHaveLength(mission.sections.parts.length)
      mission.sections.parts.forEach((_, i) => {
        const wanted = Array.isArray(ground) ? ground[i] : ground
        expect(groundOf(sectionQuestion(mission, i).scene!), `${id}#${i}`).toBe(wanted ?? undefined)
      })
    }
  })
})
