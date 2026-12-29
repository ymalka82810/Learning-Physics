import { memoryCards } from '../../content/memory'
import { explanationOf } from '../../content/explain'
import type { Rng } from '../questions/random'
import type { SubtopicProgress } from '../shared/types'
import { formulaSheet } from '../practice/formula-sheet'

/* כל החוקים של ״מצאו את הזוג״. אין כאן מסך ואין שמירה. */

/** ההתקדמות במשחק נשמרת בתוך progress, במפתח שאינו תת נושא. answered נשאר 0, ולכן היא לא נספרת כשאלות */
export const MEMORY_KEY = 'memory'

/** back: מה כתוב על הגב של הקלפים שאינם הנוסחה עצמה */
export const LEVELS = [
  { id: 'name', title: 'מה מחשבים', hint: 'לכל נוסחה, מה היא מחשבת', back: 'מה מחשבים' },
  { id: 'case', title: 'איזה מצב', hint: 'לכל מצב, הנוסחה שמתאימה לו', back: 'מצב' },
  { id: 'other', title: 'צורה אחרת', hint: 'לכל נוסחה, אותה נוסחה כשמבודדים משתנה אחר', back: 'צורה אחרת' },
] as const

export type Level = (typeof LEVELS)[number]['id']

/** כמה זוגות בלוח מלא */
export const PAIRS = 6
/** בפחות זוגות אין משחק */
export const FEWEST = 3
/** הלוח שמערבב את כל הנושאים */
export const MIXED = 'all'
/** הנקודות על זוג ברמה הראשונה, לפי כמה זוגות ברצף נמצאו בלי טעות. לוח מלא בלי טעויות: 600 */
export const STREAK_POINTS = [40, 60, 80, 120, 140, 160] as const
/** ברמה 2 פי אחד וחצי, וברמה 3 כפול */
const LEVEL_FACTOR: Record<Level, number> = { name: 1, case: 1.5, other: 2 }
export const pairPoints = (level: Level, streak: number) => STREAK_POINTS[Math.min(streak, STREAK_POINTS.length) - 1]! * LEVEL_FACTOR[level]
/** המפתח של השיא, לכל נושא ורמה */
export const recordKey = (topic: string, level: Level) => `${topic}:${level}`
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

/** כל הנוסחאות שאפשר לשחק איתן ברמה הזאת, מתתי הנושאים הפתוחים. of: רק מנושא אחד */
export function pool(level: Level, open: (subtopicId: string) => boolean, of: string = MIXED): Pair[] {
  return formulaSheet(open).filter((topic) => of === MIXED || topic.id === of).flatMap((topic) =>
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

/** כמה זוגות שונים אפשר לשים על לוח אחד */
const variety = (pairs: Pair[]) => new Set(pairs.map((p) => groupOf(p.slug))).size

export interface Topic {
  id: string
  title: string
  /** הרמות שיש בהן מספיק נוסחאות */
  levels: Level[]
}

/** הלוחות שאפשר לשחק בהם: אחד לכל נושא שיש בו מספיק נוסחאות פתוחות, ובסוף אחד שמערבב הכול */
export function topicsToPlay(open: (subtopicId: string) => boolean): Topic[] {
  const levelsOf = (id: string) => LEVELS.map((l) => l.id).filter((level) => variety(pool(level, open, id)) >= FEWEST)
  const single = formulaSheet(open).map(({ id, title }) => ({ id, title, levels: levelsOf(id) })).filter((t) => t.levels.length > 0)
  return single.length > 1 ? [...single, { id: MIXED, title: 'הכול מעורבב', levels: levelsOf(MIXED) }] : single
}

/** רמה נפתחת אחרי שמסיימים את זו שלפניה, או כשכבר יש בה שיא */
export function isUnlocked(topic: Topic, level: Level, records: Record<string, number> = {}) {
  const before = topic.levels[topic.levels.indexOf(level) - 1]
  return !before || records[recordKey(topic.id, before)] !== undefined || records[recordKey(topic.id, level)] !== undefined
}

/** הרמה הראשונה שעוד לא סיימו. null כשסיימו את כולן */
export const nextLevel = (topic: Topic, records: Record<string, number> = {}) => topic.levels.find((l) => records[recordKey(topic.id, l)] === undefined) ?? null

export interface Card {
  slug: string
  /** איזה מהשניים בזוג */
  side: 'formula' | 'match'
  /** formula: מוצג כנוסחה. אחרת משפט */
  math: boolean
  value: string
}

export interface Board {
  topic: string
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
  /** כמה זוגות נמצאו ברצף בלי טעות */
  streak: number
  score: number
  /** מה קרה עכשיו, ועל איזו נוסחה. gain: כמה נקודות נתן הזוג */
  last: { kind: 'found' | 'miss' | 'mistake'; slug: string; gain: number } | null
}

export function deal(level: Level, pairs: Pair[], rng: Rng, topic: string = MIXED): Board {
  const cards = pairs.flatMap((p): Card[] => [
    { slug: p.slug, side: 'formula', math: true, value: p.formula },
    { slug: p.slug, side: 'match', ...matchOf(level, p) },
  ])
  return { topic, level, pairs, cards: shuffle(cards, rng), open: [], found: [], seen: [], mistakes: 0, missed: {}, streak: 0, score: 0, last: null }
}

export const done = (board: Board) => board.found.length === board.pairs.length

/** הקלף שמתאים לנוסחה ברמה הזאת. משמש את הלוח, ואת הרשימה שלומדים ממנה לפני הלוח */
export function matchOf(level: Level, pair: Pair): { math: boolean; value: string } {
  if (level === 'name') return { math: false, value: pair.title }
  const card = memoryCards[pair.slug]!
  return level === 'case' ? { math: false, value: card.case } : { math: true, value: card.other! }
}

/** הופכים קלף. שניים שלא התאימו נשארים פתוחים עד ההקשה הבאה, כדי שלא יהיה שעון */
export function flip(board: Board, at: number): Board {
  const card = board.cards[at]
  if (!card || board.found.includes(card.slug)) return board
  // הקשה על אחד מהשניים שפתוחים מתחילה ממנו את התור הבא
  if (board.open.length === 2) return flip({ ...board, open: [] }, at)
  if (board.open.includes(at)) return board
  const seen = board.seen.includes(at) ? board.seen : [...board.seen, at]
  const first = board.open[0]
  if (first === undefined) return { ...board, open: [at], seen, last: null }
  const other = board.cards[first]!
  if (other.slug === card.slug) {
    const streak = board.streak + 1
    const gain = pairPoints(board.level, streak)
    return { ...board, open: [], seen, found: [...board.found, card.slug], streak, score: board.score + gain, last: { kind: 'found', slug: card.slug, gain } }
  }
  const partner = board.cards.findIndex((c, i) => i !== first && c.slug === other.slug)
  // כבר ראו איפה בן הזוג של הקלף הראשון, ובכל זאת בחרו קלף אחר
  if (!board.seen.includes(partner)) return { ...board, open: [first, at], seen, last: { kind: 'miss', slug: other.slug, gain: 0 } }
  return {
    ...board,
    open: [first, at],
    seen,
    mistakes: board.mistakes + 1,
    missed: { ...board.missed, [other.slug]: (board.missed[other.slug] ?? 0) + 1 },
    streak: 0,
    last: { kind: 'mistake', slug: other.slug, gain: 0 },
  }
}

/** ההתקדמות אחרי לוח שנגמר: השיא בנושא וברמה, ומה לחזור עליו */
export function afterBoard(progress: SubtopicProgress, board: Board): SubtopicProgress {
  const mixups = { ...progress.mixups }
  for (const { slug } of board.pairs) {
    // נוסחה שנמצאה בלי טעות יורדת בהדרגה מרשימת החזרה
    const next = (mixups[slug] ?? 0) + (board.missed[slug] ?? -1)
    if (next > 0) mixups[slug] = next
    else delete mixups[slug]
  }
  const key = recordKey(board.topic, board.level)
  return { ...progress, mixups, records: { ...progress.records, [key]: Math.max(board.score, progress.records?.[key] ?? 0) } }
}
