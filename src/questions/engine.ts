import { createRng, newSeed } from './random'
import type { Difficulty, Question, Subtopic, Template } from './types'

export function buildQuestion(source: Template, seed: number): Question {
  const n = source.numbers(createRng(seed))
  const answer = source.answer(n)
  return {
    templateId: source.id,
    seed,
    difficulty: source.difficulty,
    numbers: n,
    text: source.text(n),
    unit: source.unit,
    answer,
    hint: source.hint(n),
    solution: source.solution(n),
    // במספרים מסוימים טעות יכולה לתת במקרה את התשובה הנכונה, ואז אין מה להסביר. שתי טעויות עם אותה תוצאה מקבלות את ההסבר הראשון
    mistakes: (source.mistakes?.(n) ?? []).filter(
      (m, i, all) => !isClose(m.value, answer) && !all.slice(0, i).some((earlier) => isClose(m.value, earlier.value)),
    ),
    scene: source.scene?.(n),
  }
}

/** שאלה חדשה ברמת הקושי שנבחרה. מנסה לא לחזור על אותם מספרים פעמיים ברצף. */
export function nextQuestion(subtopic: Subtopic, difficulty: Difficulty, previous?: Question): Question | null {
  const options = subtopic.templates.filter((t) => t.difficulty === difficulty)
  if (options.length === 0) return null
  const others = options.filter((t) => t.id !== previous?.templateId)
  const pool = others.length > 0 ? others : options
  let question: Question | null = null
  for (let attempt = 0; attempt < 8; attempt++) {
    const source = pool[Math.floor(Math.random() * pool.length)] as Template
    question = buildQuestion(source, newSeed())
    if (question.text !== previous?.text) break
  }
  return question
}

/** סטייה מותרת של 1%, כדי שעיגול סביר לא ייחשב טעות. */
export function isClose(value: number, expected: number) {
  return Math.abs(value - expected) <= Math.max(Math.abs(expected) * 0.01, 1e-9)
}

/** קורא מספר כמו שמקלידים בטלפון: פסיק או נקודה, ומינוס מכל סוג. */
export function parseAnswer(raw: string): number | null {
  const text = raw.trim().replace(/[−–־]/g, '-').replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(text)) return null
  return Number(text)
}

export type Verdict = { correct: true } | { correct: false; explain: string | null }

export function checkAnswer(question: Question, value: number): Verdict {
  if (isClose(value, question.answer)) return { correct: true }
  const known = question.mistakes.find((m) => isClose(value, m.value))
  return { correct: false, explain: known?.explain ?? null }
}

/** "שנייה אחת" או "3 שניות", לתוך משפט */
export const seconds = (n: number) => (n === 1 ? 'שנייה אחת' : `${formatNumber(n)} שניות`)

export function formatNumber(value: number, digits = 2) {
  const rounded = Number(value.toFixed(digits))
  return (Object.is(rounded, -0) ? 0 : rounded).toString().replace('-', '−')
}
