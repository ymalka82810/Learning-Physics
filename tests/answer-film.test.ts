import { describe, expect, it, vi } from 'vitest'
import { choiceSeed } from '../content/extra/chained'
import { extras } from '../content/extra'
import { missions, sectionQuestion } from '../src/story/story'
import { slotFilm } from '../src/tasks/AnswerFilm'
import type { ChainItem } from '../src/tasks/chain/types'
import { slotsOf } from '../src/tasks/slots'

vi.stubGlobal('localStorage', { getItem: () => null })

const all = [...missions, ...extras.map((e) => e.mission)].filter((m) => m.chain && m.sections)

describe('סרטון אחרי הגשה של מטלה או מבחן', () => {
  it('שאלה בסעיפים מקבלת סרטון לפי התשובה, וכשהתשובה שגויה רואים גם מה קורה באמת', () => {
    let films = 0
    for (const mission of all) {
      const chain = mission.chain!(sectionQuestion(mission, 0, 1).numbers)
      const items = chain.steps.map((step, i): ChainItem => ({ kind: 'chain', seed: choiceSeed(i), step, ...(i ? { part: true } : { start: chain.start }) }))
      items.forEach((_, i) => {
        for (const slot of slotsOf(items, i)) {
          const film = slotFilm(items, i, slot, slot.value * 2 + 1)
          if (!film) continue
          films++
          expect(film.duration, `${mission.templateId} ${slot.id}`).toBeGreaterThan(0)
          expect(film.say).toBeTruthy()
        }
      })
    }
    expect(films).toBeGreaterThan(30)
  })
})
