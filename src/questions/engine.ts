import { grounds } from '../../content/ground'
import { withLeads } from '../../content/leads'
import { withGround, type Ground } from '../engine/ground'
import type { Scene } from '../engine/scene'
import { G, G_OPTIONS, setG, withG } from '../physics/dynamics'
import { createRng, newSeed } from './random'
import type { Difficulty, Numbers, Question, Subtopic, Template, Verdict } from './types'

export function buildQuestion(source: Template, seed: number): Question {
  const n = source.numbers(createRng(seed))
  const answer = source.answer(n)
  const { judge } = source
  const g = G
  return {
    templateId: source.id,
    seed,
    difficulty: source.difficulty,
    numbers: n,
    text: groupDigits(source.text(n)),
    unit: source.unit,
    answer,
    hint: groupDigits(source.hint(n)),
    solution: withLeads(source.id, n, source.solution(n)).map((step) => ({ ...step, text: groupDigits(step.text), math: step.math && groupDigits(step.math) })),
    // במספרים מסוימים טעות יכולה לתת במקרה את התשובה הנכונה, ואז אין מה להסביר. שתי טעויות עם אותה תוצאה מקבלות את ההסבר הראשון
    mistakes: (source.mistakes?.(n) ?? [])
      .filter((m, i, all) => !isClose(m.value, answer) && !all.slice(0, i).some((earlier) => isClose(m.value, earlier.value)))
      .map((m) => ({ ...m, explain: groupDigits(m.explain) })),
    scene: sceneOf(source, n),
    otherG: otherGravities(source, n),
    ...(source.choices && { choices: source.choices(n) }),
    ...(judge && { judge: (value: number) => withG(g, () => judge(n, value)) }),
  }
}

function sceneOf(source: Template, n: Numbers): Scene | undefined {
  const scene = source.scene?.(n)
  // שאלה שמוצגת שלמה מקבלת את הקרקע של הסעיף האחרון
  const listed = grounds[source.id]
  const ground: Ground | null | undefined = source.ground !== undefined ? source.ground : Array.isArray(listed) ? listed.at(-1) : listed
  return scene && ground ? withGround(scene, ground) : scene
}

/** שאלה שה־g שלה קבוע, ולכן תוצאה לפי g אחר לא מתקבלת. גם האנימציה רצה לפיו */
export function underG(g: number, build: () => Question): Question {
  const question = withG(g, build)
  const { scene } = question
  return { ...question, otherG: [], ...(scene && { scene: { ...scene, draw: (c, view) => withG(g, () => scene.draw(c, view)) } }) }
}

function otherGravities(source: Template, n: Numbers) {
  const chosen = G
  const found = G_OPTIONS.filter((g) => g !== chosen).map((g) => {
    setG(g)
    return { g: g as number, value: source.answer(n) }
  })
  setG(chosen)
  return found
}

/** שאלה חדשה ברמת הקושי שנבחרה. מנסה לא לחזור על אותם מספרים פעמיים ברצף. prefer: סוג שמעדיפים, אם יש ממנו ברמה הזאת */
export function nextQuestion(subtopic: Subtopic, difficulty: Difficulty, previous?: Question, prefer?: (template: Template) => boolean): Question | null {
  const options = subtopic.templates.filter((t) => t.difficulty === difficulty)
  if (options.length === 0) return null
  const others = options.filter((t) => t.id !== previous?.templateId)
  const wanted = prefer ? others.filter(prefer) : []
  const pool = wanted.length > 0 ? wanted : others.length > 0 ? others : options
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

/** קורא מספר כמו שמקלידים בטלפון: פסיק או נקודה, פסיקי אלפים, ומינוס מכל סוג. */
export function parseAnswer(raw: string): number | null {
  let text = raw.trim().replace(/[−–־]/g, '-')
  text = /^-?[1-9]\d{0,2}(,\d{3})+(\.\d*)?$/.test(text) ? text.replaceAll(',', '') : text.replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(text)) return null
  return Number(text)
}

export function checkAnswer(question: Question, value: number): Verdict {
  if (question.judge) return question.judge(value)
  // במספר קטן העיגול שהאתר עצמו מציג יכול לסטות ביותר מ־1%: ‎0.306 מוצג כ־0.31
  if (isClose(value, question.answer) || value === roundAnswer(question.answer)) return { correct: true }
  const known = question.mistakes.find((m) => isClose(value, m.value))
  if (known) return { correct: false, explain: known.explain }
  const other = question.otherG.find((o) => isClose(value, o.value))
  return {
    correct: false,
    explain: other ? `זו התוצאה עם g = ${other.g}. כאן מחשבים עם g = ${G}, כמו שנבחר בהגדרות.` : null,
  }
}

/** "שנייה אחת" או "3 שניות", לתוך משפט */
export const seconds = (n: number) => (n === 1 ? 'שנייה אחת' : `${formatNumber(n)} שניות`)

/** שאריות של חישוב בינארי, כמו 29.049999999999997, מקוצרות */
const trimNoise = (text: string) => text.replace(/\d+\.\d{7,}/g, (digits) => String(Number(Number(digits).toFixed(4))))

/** פסיק אחרי כל שלוש ספרות: 5400 הופך ל־5,400. ספרות שאחרי הנקודה לא משתנות. כך גם בשדה שכותבים בו, שבו כל ספרה נשארת */
export const withCommas = (text: string) =>
  text.replace(/(?<![\d.,])\d{4,}/g, (digits) => digits.replace(/\B(?=(\d{3})+$)/g, ','))

/** הפסיקים בטקסט של האתר, בלי זנב של חישוב במחשב */
export const groupDigits = (text: string) => withCommas(trimNoise(text))

/** תשובה מעוגלת לשתי ספרות אחרי הנקודה. במספר קטן מאוד נשמרות שלוש ספרות, כדי שלא יוצג 0 */
export const roundAnswer = (value: number) => Number(Math.abs(value) < 0.1 ? value.toPrecision(3) : value.toFixed(2))
export const showAnswer = (value: number) => formatNumber(roundAnswer(value), 20)

export function formatNumber(value: number, digits = 2) {
  const rounded = Number(value.toFixed(digits))
  return groupDigits((Object.is(rounded, -0) ? 0 : rounded).toString().replace('-', '−'))
}
