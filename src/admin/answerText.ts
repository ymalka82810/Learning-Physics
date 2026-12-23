import { findSubtopic } from '../../content/topics'
import { buildQuestion, showAnswer } from '../questions/engine'
import type { Question } from '../questions/types'
import { missions, practiceMission, sectionQuestion, sectionsIntro } from '../story/story'
import type { SavedAnswer } from './data'

export interface AnswerLine {
  ask: string | null
  given: string
  expected: string
  correct: boolean
  hint: boolean
}

export interface AnswerDetails {
  intro: string | null
  lines: AnswerLine[]
}

const letters = 'אבגדהוזחטי'
const same = (a: number, b: number) => Math.abs(a - b) <= Math.max(Math.abs(b) * 1e-6, 1e-9)
const say = (value: number | null | undefined, unit: string) => (value === null || value === undefined ? 'פתח את הפתרון' : `${showAnswer(value)} ${unit}`.trim())

/**
 * מה נשאל ומה נענה. השאלה נבנית מחדש מהתבנית ומהמספר שנשמר. אם התבנית השתנתה מאז והמספרים כבר לא מתאימים,
 * מוצגים רק התשובה והתוצאה, בלי לנחש את הנוסח.
 */
export function answerDetails(a: SavedAnswer): AnswerDetails {
  const source = findSubtopic(a.subtopicId)?.subtopic.templates.find((t) => t.id === a.templateId)
  const mission = missions.some((m) => m.templateId === a.templateId && m.sections) ? practiceMission(a.templateId) : null
  const sections = (): Question[] => (mission ? mission.sections!.parts.map((_, i) => sectionQuestion(mission, i, a.seed)) : [])
  let parts: Question[] = []
  try {
    parts = sections()
  } catch {
    parts = []
  }
  const intro = () => (mission ? sectionsIntro(mission, a.seed) : null)

  if (a.parts) {
    const fits = a.parts.every((p, i) => parts[i] && same(parts[i].answer, p.expected))
    return {
      intro: fits ? intro() : null,
      lines: a.parts.map((p, i) => ({
        ask: `סעיף ${letters[i]}${fits ? `. ${parts[i]!.text}` : ''}`,
        given: say(p.value, fits ? parts[i]!.unit : ''),
        expected: say(p.expected, fits ? parts[i]!.unit : ''),
        correct: p.correct,
        hint: p.hint,
      })),
    }
  }

  const line = (question: Question | null): AnswerLine => ({
    ask: question?.text ?? null,
    given: say(a.value, question?.unit ?? ''),
    expected: say(a.expected, question?.unit ?? ''),
    correct: a.correct,
    hint: a.hintUsed,
  })
  if (source && a.expected !== undefined) {
    // בשאלה עם סעיפים שנשמרה לפני שנשמרו כל הסעיפים, התשובה היא של הסעיף האחרון
    const last = parts.at(-1)
    if (last && same(last.answer, a.expected)) return { intro: intro(), lines: [{ ...line(last), ask: `הסעיף האחרון. ${last.text}` }] }
    const plain = buildQuestion(source, a.seed)
    if (same(plain.answer, a.expected)) return { intro: null, lines: [line(plain)] }
  }
  return { intro: null, lines: [line(null)] }
}
