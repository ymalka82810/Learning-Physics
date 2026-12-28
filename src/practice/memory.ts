import { memoryCards } from '../../content/memory'
import { explanationOf } from '../../content/explain'
import type { Rng } from '../questions/random'
import type { SubtopicProgress } from '../shared/types'
import { formulaSheet } from './formula-sheet'

/* כל החוקים של משחק הזיכרון. אין כאן מסך ואין שמירה. */

/** ההתקדמות במשחק נשמרת בתוך progress, במפתח שאינו תת נושא. answered נשאר 0, ולכן היא לא נספרת כשאלות */
export const MEMORY_KEY = 'memory'

export const LEVELS = [
  { id: 'name', title: 'מה מחשבים', hint: 'לכל נוסחה, מה היא מחשבת' },
  { id: 'case', title: 'איזה מצב', hint: 'לכל מצב, הנוסחה שמתאימה לו' },
  { id: 'other', title: 'צורה אחרת', hint: 'לכל נוסחה, אותה נוסחה כשמבודדים משתנה אחר' },
] as const

export type Level = (typeof LEVELS)[number]['id']

/** כמה זוגות בלוח מלא. רק לוח מלא נותן נקודות */
export const PAIRS = 6
/** כמה זוגות מהלוח יכולים להיות כאלה שהתבלבלו בהם */
const REPEATS = 3

export interface Pair {
  /** ה־slug של ההסבר */
  slug: string
  formula: string
  /** מה הנוסחה אומרת, מוצג כשמוצאים את הזוג */
  text: string
  title: string
}

/** כל הנוסחאות שאפשר לשחק איתן ברמה הזאת, מתתי הנושאים הפתוחים */
export function pool(level: Level, open: (subtopicId: string) => boolean): Pair[] {
  return formulaSheet(open).flatMap((topic) =>
    topic.subtopics.flatMap((s) =>
      s.formulas.flatMap((f) => {
        const found = explanationOf(f.math)
        const card = found && memoryCards[found.slug]
        if (!card || (level === 'other' && !card.other)) return []
        return [{ slug: found.slug, formula: f.math, text: f.text, title: found.title }]
      }),
    ),
  )
}

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

const groupOf = (slug: string) => memoryCards[slug]?.group ?? slug

/** עד שש נוסחאות ללוח: קודם כאלה שהתבלבלו בהן, ואף פעם לא שתיים מאותה קבוצה */
export function pickPairs(from: Pair[], mixups: Record<string, number>, rng: Rng): Pair[] {
  const all = shuffle(from, rng)
  const chosen: Pair[] = []
  const groups = new Set<string>()
  const take = (list: Pair[], limit: number) => {
    for (const pair of list) {
      if (chosen.length >= limit) return
      if (groups.has(groupOf(pair.slug))) continue
      groups.add(groupOf(pair.slug))
      chosen.push(pair)
    }
  }
  take(all.filter((p) => mixups[p.slug]).sort((a, b) => mixups[b.slug]! - mixups[a.slug]!), REPEATS)
  take(all, PAIRS)
  return chosen
}

export interface Card {
  slug: string
  /** איזה מהשניים בזוג */
  side: 'formula' | 'match'
  /** formula: מוצג כנוסחה. אחרת משפט */
  math: boolean
  value: string
}

export interface Board {
  level: Level
  pairs: Pair[]
  cards: Card[]
  /** קלפים פתוחים שעוד לא נמצא להם זוג: אחד, או שניים שלא התאימו */
  open: number[]
  found: string[]
  /** קלפים שכבר נחשפו פעם */
  seen: number[]
  /** טעות היא פספוס של זוג שכבר ראו את שני הצדדים שלו, ולא ניחוש של קלף חדש */
  mistakes: number
  /** כמה טעויות היו בכל נוסחה */
  missed: Record<string, number>
}

export function deal(level: Level, pairs: Pair[], rng: Rng): Board {
  const cards = pairs.flatMap((p): Card[] => {
    const match =
      level === 'name' ? { math: false, value: p.title } : level === 'case' ? { math: false, value: memoryCards[p.slug]!.case } : { math: true, value: memoryCards[p.slug]!.other! }
    return [
      { slug: p.slug, side: 'formula', math: true, value: p.formula },
      { slug: p.slug, side: 'match', ...match },
    ]
  })
  return { level, pairs, cards: shuffle(cards, rng), open: [], found: [], seen: [], mistakes: 0, missed: {} }
}

export const done = (board: Board) => board.found.length === board.pairs.length

/** הופכים קלף. שניים שלא התאימו נשארים פתוחים עד ההקשה הבאה, כדי שלא יהיה שעון */
export function flip(board: Board, at: number): Board {
  const card = board.cards[at]
  if (!card || board.found.includes(card.slug)) return board
  if (board.open.length === 2) return board.open.includes(at) ? { ...board, open: [] } : flip({ ...board, open: [] }, at)
  if (board.open.includes(at)) return board
  const seen = board.seen.includes(at) ? board.seen : [...board.seen, at]
  const first = board.open[0]
  if (first === undefined) return { ...board, open: [at], seen }
  const other = board.cards[first]!
  if (other.slug === card.slug) return { ...board, open: [], seen, found: [...board.found, card.slug] }
  const partner = board.cards.findIndex((c, i) => i !== first && c.slug === other.slug)
  // כבר ראו איפה בן הזוג של הקלף הראשון, ובכל זאת בחרו קלף אחר
  if (!board.seen.includes(partner)) return { ...board, open: [first, at], seen }
  return { ...board, open: [first, at], seen, mistakes: board.mistakes + 1, missed: { ...board.missed, [other.slug]: (board.missed[other.slug] ?? 0) + 1 } }
}

/** ההתקדמות אחרי לוח שנגמר: השיא ברמה, ומה לחזור עליו */
export function afterBoard(progress: SubtopicProgress, board: Board): SubtopicProgress {
  const best = progress.memory?.[board.level]
  const mixups = { ...progress.mixups }
  for (const { slug } of board.pairs) {
    // נוסחה שנמצאה בלי טעות יורדת בהדרגה מרשימת החזרה
    const next = (mixups[slug] ?? 0) + (board.missed[slug] ?? -1)
    if (next > 0) mixups[slug] = next
    else delete mixups[slug]
  }
  const full = board.pairs.length === PAIRS
  return {
    ...progress,
    mixups,
    ...(full && { memory: { ...progress.memory, [board.level]: Math.min(board.mistakes, best ?? board.mistakes) } }),
  }
}
