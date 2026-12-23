import type { Difficulty, Numbers, Template } from '../../src/questions/types'
import { template } from '../../src/questions/types'
import type { Rng } from '../../src/questions/random'
import { mission, type Mission, type Part } from '../../src/story/mission'
import type { Scene } from '../../src/engine/scene'

/**
 * שאלה עם סעיפים שהתבנית שלה נבנית מהסעיפים: לתרגול בלבד, או גם כשלב במפה. כשמציגים אותה כשאלה אחת (אתגר יומי, מבחן),
 * שואלים את הסעיף האחרון והפתרון עובר על כולם.
 */
export interface Extra {
  subtopicId: string
  template: Template
  mission: Mission
}

export function extraQuestion<N extends Numbers>(o: {
  subtopicId: string
  id: string
  /** רק לשלב במפה: שם, עלילה, ומה קרה בסוף. bonus: שלב שאפשר לדלג עליו */
  title?: string
  event?: string
  win?: string
  fail?: string
  bonus?: boolean
  difficulty: Difficulty
  numbers: (rng: Rng) => N
  intro: (n: N) => string
  parts: Part<N>[]
  scene: (n: N) => Scene
}): Extra {
  const last = o.parts.at(-1)!
  return {
    subtopicId: o.subtopicId,
    template: template<N>({
      id: o.id,
      difficulty: o.difficulty,
      numbers: o.numbers,
      text: (n) => `${o.intro(n)} ${last.ask(n)}`,
      unit: last.unit,
      answer: last.answer,
      hint: last.hint,
      solution: (n) => o.parts.flatMap((p) => p.solution(n)),
      mistakes: last.mistakes,
      scene: o.scene,
    }),
    mission: mission<N>({
      subtopicId: o.subtopicId,
      templateId: o.id,
      title: o.title ?? '',
      event: o.event ? [o.event] : [],
      bonus: o.bonus,
      sections: { intro: o.intro, parts: o.parts },
      win: o.win ?? '',
      fail: o.fail ?? '',
    }),
  }
}
