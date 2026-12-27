import { makeFilm, type Film } from '../../src/engine/film/film'
import type { Shot } from '../../src/engine/film/shots'
import { G } from '../../src/physics/dynamics'
import { isClose } from '../../src/questions/engine'
import type { Scene } from '../../src/engine/scene'
import type { Question } from '../../src/questions/types'
import { extras } from '../extra'
import { missions, missionTemplate } from '../../src/story/story'
import { solve } from '../../src/tasks/chain/engine'
import { chainShot } from './chain'
import { circle } from './circle'
import { fall } from './fall'
import { math } from './math'
import { newton } from './newton'
import type { Clips } from './types'
import { velocity } from './velocity'

export const clips: Clips = { ...velocity, ...fall, ...newton, ...math, ...circle }

const missionOf = (templateId: string) => missions.find((m) => m.templateId === templateId) ?? extras.find((e) => e.mission.templateId === templateId)?.mission

/** איזה סעיף השאלה. שאלה בלי סעיפים היא אותה שאלה כמו אחד הסעיפים, ומזהים אותו לפי היחידה והתשובה */
function partOf(question: Question) {
  const mission = missionOf(question.templateId)
  const parts = mission?.sections?.parts
  if (!mission || !parts) return null
  if (question.part) {
    const part = parts.find((p) => p.id === question.part)
    return part ? { mission, part } : null
  }
  const n = question.numbers
  const found = parts.filter((p) => (p.unit ?? missionTemplate(mission).unit) === question.unit && isClose(p.answer(n), question.answer))
  // כמה סעיפים עם אותה תשובה: האחרון, שעליו שואלים כששואלים את השאלה כולה
  const part = found.at(-1)
  return part ? { mission, part } : null
}

/** מה קורה לפי התשובה, או null כשאין לשאלה צילום משלה */
export function shotFor(question: Question): ((answer: number) => Shot) | null {
  const found = partOf(question)
  // בתשובה שבוחרים מתוך משפטים המספר הוא רק המקום ברשימה
  if (!found || found.part.choices?.(question.numbers).some((c) => c.label.length > 14)) return null
  const { mission, part } = found
  if (mission.chain) {
    const { start, steps } = mission.chain(question.numbers)
    const all = solve(start, steps, G).slice(0, part.section! + 1)
    // התשובות של הקטע מסודרות כמו הסעיפים שלו
    const answer = all[part.section!]?.answers[mission.sections!.parts.filter((p) => p.section === part.section).indexOf(part)]
    return answer && !answer.words && !answer.marks ? chainShot(start, all, answer.key, G) : null
  }
  const clip = clips[mission.templateId]?.[part.id]
  return clip ? (answer) => clip(question.numbers, answer) : null
}

/** הסרטון שאחרי תשובה. null כשאין לשאלה ציור בכלל */
export function filmFor(question: Question, given: number, correct: boolean, bare: boolean): Film | null {
  const { scene } = question
  if (!scene) return null
  const shot = shotFor(question) ?? (() => ({ kind: 'plain' }) as const)
  return makeFilm({ scene, shotOf: shot, given, answer: question.answer, correct, bare, choice: Boolean(partOf(question)?.part.choices?.(question.numbers)) })
}

/** אירוע כפי שקרה באמת, למסכים שבהם אין מה לשנות לפי התשובה */
export const trueFilm = (scene: Scene, correct: boolean): Film =>
  makeFilm({ scene, shotOf: () => ({ kind: 'plain' }), given: 0, answer: 0, correct, bare: false })
