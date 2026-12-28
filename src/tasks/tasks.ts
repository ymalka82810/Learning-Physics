import type { Timestamp } from 'firebase/firestore'
import { findSubtopic } from '../../content/topics'
import { buildQuestion, showAnswer, underG } from '../questions/engine'
import { newSeed } from '../questions/random'
import { DIFFICULTIES, type Choice, type Difficulty, type Question, type Subtopic } from '../questions/types'
import type { Time } from '../shared/types'
import { calculate } from './calc'
import type { ChainItem } from './chain/types'
import { mixed, wrongAnswers } from './choices'
import { readGraph, taskGraphScene, type Ask, type TaskGraph } from './graph'
import { lawOf, quantityOf, showGiven, solveLaw, unitInWords } from './laws'

/** שאלה מהאתר, עם אותם מספרים לכל הכיתה */
export interface SiteItem {
  kind: 'site'
  subtopicId: string
  templateId: string
  seed: number
  /** אמריקאית: האתר מוסיף שלוש תשובות שגויות */
  american: boolean
  /** במבחן: ה־g שהמורה קבע. בלעדיו מחשבים לפי ההגדרה של מי שפותר */
  g?: number
}

/** הפתיח של שאלה בסעיפים, כמו בספר: סיפור, ותמונה או גרף שכל הסעיפים מתייחסים אליהם */
export interface Stem {
  text: string
  image?: string
  graph?: TaskGraph
}

/** שאלה שהמורה כתב. text יכול להיות ריק, ואז מוצגים רק הנתונים או התרגיל */
interface Written {
  kind: 'own'
  text: string
  /** קובע את סדר התשובות באמריקאית */
  seed: number
  /** מזהה של תמונה או שרטוט ב־taskImages */
  image?: string
  /** גרף שהמורה בנה */
  graph?: TaskGraph
  /** מזהה, כדי ששאלות המשך יוכלו לקחת את התשובה */
  id?: string
  /** שאלת המשך: סעיף נוסף של השאלה שלפניה */
  part?: boolean
  /** הפתיח. רק בסעיף הראשון של השאלה */
  stem?: Stem
  /** מתי המורה תיקן את השאלה אחרי שנשלחה, במילישניות */
  fixed?: number
  /** בשאלה עם תשובות במילים: התשובות לפני התיקון, כדי לדעת על מה לחץ מי שענה לפניו */
  was?: string[]
}
/** המורה הקליד את הגדלים, והאתר מחשב לפי נוסחה */
export interface LawItem extends Written {
  by: 'law'
  law: string
  find: string
  values: Record<string, number>
  /** כמויות שהן התשובה של סעיף קודם: הסימן, ומזהה השאלה */
  from?: Record<string, string>
  /** שלוש התשובות השגויות באמריקאית, או null כשהתלמיד מקליד מספר */
  wrong: number[] | null
}
/** המורה הקליד תרגיל, והאתר מחשב אותו */
export interface SumItem extends Written {
  by: 'sum'
  sum: string
  unit: string
  wrong: number[] | null
}
/** התשובה נקראת מהגרף שהמורה בנה */
export interface GraphItem extends Written {
  by: 'graph'
  graph: TaskGraph
  /** הגרף הוא זה שבפתיח, ולכן לא מציירים אותו שוב בסעיף */
  stemGraph?: boolean
  ask: Ask
  t1: number
  /** בקטע: עד מתי */
  t2: number
  wrong: number[] | null
}
/** אמריקאית שהתשובות בה במילים, בלי חישוב. הראשונה היא הנכונה */
export interface WordsItem extends Written {
  by: 'words'
  options: string[]
}
export type OwnItem = LawItem | SumItem | WordsItem | GraphItem
export type Item = SiteItem | OwnItem | ChainItem

/** מטלה לכיתה, במסמך classes/<כיתה>/tasks/<מטלה> */
export interface Task {
  id: string
  title: string
  items: Item[]
  /** מתי המטלה נסגרת, או null כשאין הגבלת זמן */
  due: Timestamp | null
  /** מתי המטלה מופיעה אצל התלמידים. חסר או null כשהיא מופיעה מיד */
  opens?: Timestamp | null
  createdAt: Time
  /** המורה כיבה את הרמזים או את הנוסחאות. נשמר רק כשכבוי */
  noHints?: boolean
  noFormulas?: boolean
  /** כדי לחזור ולתקן צריך אישור של המורה */
  askFirst?: boolean
  /** טעות נגררת מורידה ניקוד */
  carried?: 'deduct'
  /** כמה אחוזים מותר לסטות מהתשובה. חסר: אחוז אחד */
  tolerance?: number
}

/** תשובה שלא התאימה לחישוב של האתר */
export interface Miss {
  /** מספר השאלה במטלה, מ־0 */
  question: number
  /** הגודל שנשאל, בשאלה בסעיפים */
  key?: string
  value: number
  /** השעה לפי המכשיר של התלמיד, במילישניות */
  at: number
}

/** מה תלמיד ענה במטלה אחת, לפי סדר השאלות */
export interface Work {
  /** בחצאים: 2 נכון, 1 אחרי רמז או טעות, 0 לא נפתר */
  results: number[]
  /** התשובות הלא נכונות, לפי הסדר. מהן המורה מקבל הודעה */
  misses: Miss[]
  /** התשובה האחרונה בכל שדה. results הוא מה שנשמר במטלות מלפני שאפשר היה לתקן בלי הגבלה */
  answers?: Record<string, number>
  /** הניקוד הטוב ביותר בכל שדה, 0 עד 1. לא יורד */
  points?: Record<string, number>
  /** ההגשה, ואחריה כל פעם שהציון עלה */
  rounds?: Round[]
  /** כשצריך אישור כדי לתקן: באיזה סבב נבדק כל שדה, וכמה פעמים ביקשו */
  turns?: Record<string, number>
  asked?: number
  askedAt?: number
  /** ההסבר שהתלמיד כתב, לפי מספר הסעיף. נשמר לבד, לא עם התשובות */
  notes?: Record<string, string>
  /** כמה קבצים של דף פתרון צורפו */
  files?: number
  /** מה שהמורה כתב ליד העבודה. נקרא ממקום אחר במסמך, ולא נשמר עם התשובות */
  marks?: Record<string, number>
  reply?: Reply
}
export interface Round {
  at: number
  grade: number
}
/** תשובת המורה לבקשה לתקן */
export interface Reply {
  /** על איזו בקשה ענה */
  asked: number
  /** כמה סבבי תיקון אושרו עד עכשיו */
  turn: number
  ok: boolean
}

/** כמה שאלות יכולות להיות במטלה. אותו מספר מופיע ב־firestore.rules */
export const MAX_ITEMS = 30

/** השאלה עצמה. null כשהיא כבר לא קיימת באתר. לסעיף של chain אין שאלה אחת: ראו slots.ts */
export function questionOf(item: Item): Question | null {
  if (item.kind === 'chain') return null
  if (item.kind === 'site') {
    const source = findSubtopic(item.subtopicId)?.subtopic.templates.find((t) => t.id === item.templateId)
    if (!source) return null
    const { g } = item
    const question = g === undefined ? buildQuestion(source, item.seed) : underG(g, () => buildQuestion(source, item.seed))
    if (!item.american) return question
    const wrong = wrongAnswers(question.answer, Object.values(question.numbers), item.seed, question.mistakes.map((m) => m.value), question.otherG.map((o) => o.value))
    return { ...question, choices: numberChoices(question.answer, wrong, item.seed) }
  }
  const { text, seed, image, graph } = item
  const base = { templateId: 'own', seed, difficulty: 'medium' as const, numbers: {}, hint: '', mistakes: [], otherG: [], ...(image && { image }), ...(graph && !(item.by === 'graph' && item.stemGraph) && { scene: taskGraphScene(graph) }) }
  if (item.by === 'words')
    return {
      ...base,
      text,
      unit: '',
      answer: 0,
      choices: mixed(item.options.map((label, value) => ({ value, label })), seed),
      solution: [{ text: `התשובה הנכונה: ${item.options[0]}` }],
    }
  if (item.by === 'sum') {
    const sum = calculate(item.sum)
    if (!sum) return null
    const answer = showAnswer(sum.value)
    return {
      ...base,
      text: text || 'כמה זה?',
      ...(!text && { math: [sum.math] }),
      unit: item.unit,
      answer: sum.value,
      ...(item.wrong && { choices: numberChoices(sum.value, item.wrong, seed) }),
      solution: [sum.exercise ? { text: 'החישוב:', math: `${sum.math} = ${answer}` } : { text: `התשובה היא ${answer} ${item.unit}`.trim() }],
    }
  }
  if (item.by === 'graph') {
    const read = readGraph(item.graph, item.ask, item.t1, item.t2)
    if (!read) return null
    return {
      ...base,
      text: text || `מצאו לפי הגרף את ${read.name}.`,
      unit: unitInWords(read),
      answer: read.value,
      ...(item.wrong && { choices: numberChoices(read.value, item.wrong, seed) }),
      solution: [{ text: read.text, math: read.math }],
    }
  }
  const law = lawOf(item.law)
  const sum = law && solveLaw(law, item.find, item.values)
  if (!law || !sum) return null
  const wanted = quantityOf(law, item.find)
  return {
    ...base,
    text: text || `חשבו את ${wanted.name}.`,
    math: [...law.quantities.filter((q) => q !== wanted).map((q) => showGiven(q, item.values[q.sign]!)), `${wanted.sign} = ?`],
    unit: unitInWords(wanted),
    answer: sum.value,
    ...(item.wrong && { choices: numberChoices(sum.value, item.wrong, seed) }),
    solution: [
      { text: 'הנוסחה:', math: `${wanted.sign} = ${law.find[item.find]}` },
      { text: 'מציבים את הנתונים ומחשבים:', math: `${wanted.sign} = ${sum.math} = ${showAnswer(sum.value)} ${wanted.unit}`.trim() },
    ],
  }
}

const numberChoices = (answer: number, wrong: number[], seed: number): Choice[] =>
  mixed([answer, ...wrong].map((value) => ({ value, label: showAnswer(value) })), seed)

/** התשובה כמו שהיא מוצגת, גם כשהיא במילים */
export const labelOf = (question: Question, value: number) =>
  `${question.choices?.find((c) => c.value === value)?.label ?? showAnswer(value)} ${question.unit}`.trim()

/** בוחר שאלות מתת נושא, מהקלה לקשה. חוזר על אותו סוג שאלה רק כשנגמרו האחרים. */
export function drawItems(subtopic: Subtopic, difficulty: Difficulty | 'mixed', count: number, already: Item[], american: boolean): SiteItem[] {
  const pool = subtopic.templates.filter((t) => difficulty === 'mixed' || t.difficulty === difficulty)
  const used = (id: string) => already.filter((i) => i.kind === 'site' && i.templateId === id).length
  const order = pool
    .map((template) => ({ template, used: used(template.id), luck: Math.random() }))
    .sort((a, b) => a.used - b.used || a.luck - b.luck)
    .map((p) => p.template)
  if (order.length === 0) return []
  return Array.from({ length: count }, (_, i) => order[i % order.length]!)
    .sort((a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty))
    .map((t) => ({ kind: 'site', subtopicId: subtopic.id, templateId: t.id, seed: newSeed(), american }))
}

/** מה כבוי במטלה, במילים. ריק כשהכול פתוח */
export function helpOff({ noHints, noFormulas }: Pick<Task, 'noHints' | 'noFormulas'>) {
  if (noHints && noFormulas) return 'בלי רמזים ובלי נוסחאות'
  return noHints ? 'בלי רמזים' : noFormulas ? 'בלי נוסחאות' : ''
}

/** האם התלמידים כבר רואים את המטלה */
export const isOpened = (task: Pick<Task, 'opens'>, now: number) => !task.opens || task.opens.toMillis() <= now

/** הוגשה. גם אחרי ההגשה אפשר לתקן, עד המועד */
export const isDone = (task: Pick<Task, 'items'>, work: Work | undefined) => !!work?.rounds?.length || (work?.results.length ?? 0) >= task.items.length

/** 1 הופך ל״שאלה אחת״ */
export const countQuestions = (n: number) => (n === 1 ? 'שאלה אחת' : `${n} שאלות`)
