import { describe, expect, it } from 'vitest'
import { explanationOf } from '../content/explain'
import { memoryCards, NOT_PLAYED } from '../content/memory'
import { gameState } from '../src/game/rules'
import { formulaSheet } from '../src/practice/formula-sheet'
import { EMPTY } from '../src/practice/mastery'
import { afterBoard, deal, pick, isUnlocked, LEVELS, MEMORY_KEY, MIXED, nextLevel, pairPoints, PAIRS, pickPairs, pool, topicsToPlay, type Board } from '../src/games/pairs'
import { inNotation, NOTATION, QUANTITIES, toNotation } from '../src/questions/notation'
import { createRng } from '../src/questions/random'

const sheet = formulaSheet().flatMap((t) => t.subtopics.flatMap((s) => s.formulas))
const slugs = sheet.map((f) => explanationOf(f.math)!.slug)
const formulaOf = (slug: string) => sheet[slugs.indexOf(slug)]!.math
const open = () => true

/** מחשב ביטוי כמו שהוא כתוב בנוסחה. vars: ערך לכל שם */
function evaluate(math: string, vars: (name: string) => number): number {
  const tokens = math.replace(/\u2060/g, '').match(/√|²|[()·/+−]|[^\s()·/+−²√]+/g)!
  let at = 0
  const sum = (): number => {
    let value = product()
    while (tokens[at] === '+' || tokens[at] === '−') value += (tokens[at++] === '+' ? 1 : -1) * product()
    return value
  }
  const product = (): number => {
    let value = unary()
    while (tokens[at] === '·' || tokens[at] === '/') value = tokens[at++] === '·' ? value * unary() : value / unary()
    return value
  }
  const unary = (): number => (tokens[at] === '−' ? (at++, -unary()) : power())
  const power = (): number => {
    const value = atom()
    return tokens[at] === '²' ? (at++, value ** 2) : value
  }
  const atom = (): number => {
    const token = tokens[at++]!
    if (token === '(') {
      const value = sum()
      at++
      return value
    }
    if (token === '√') return Math.sqrt(atom())
    const trig = /^(sin|cos|tan)(.*)$/.exec(token)
    if (trig) {
      // "sinθ" ו־"sin θ" נחשבים אותו דבר, ושניהם נשמרים תחת אותו שם כשמבודדים אותם
      const whole = vars(`${trig[1]}θ`)
      if (!trig[2]) at++
      return whole
    }
    if (/^\d/.test(token)) return Number(token)
    return token === 'π' ? Math.PI : vars(token)
  }
  return sum()
}

const sides = (math: string) => math.replace(/\u2060/g, '').split(/ [=≥≤] /) as [string, string]

/** מגדיל ערכים אקראיים לכל מי שמופיע, מחשב את המבודד ומציב בנוסחה המקורית */
function agrees(original: string, other: string) {
  const [target, expression] = sides(other)
  const name = target.replace(/^(sin|cos|tan) /, '$1')
  const rng = createRng(7)
  let checked = 0
  for (let tries = 0; tries < 2000 && checked < 20; tries++) {
    const values = new Map<string, number>()
    const vars = (key: string) => values.get(key) ?? (values.set(key, 1 + rng() * 20), values.get(key)!)
    const result = evaluate(expression, vars)
    if (!Number.isFinite(result)) continue
    values.set(name, result)
    const [left, right] = sides(original).map((side) => evaluate(side, vars)) as [number, number]
    if (!Number.isFinite(left) || !Number.isFinite(right)) continue
    // שורש מאבד את הסימן, ולכן מציבים רק ערכים שבהם מה שבתוך ריבוע יצא חיובי
    if (expression.startsWith('√') && Math.abs(left - right) > 1e-6 * Math.max(1, Math.abs(left))) return false
    expect(right).toBeCloseTo(left, 6)
    checked++
  }
  return checked === 20
}

describe('התוכן של מצאו את הזוג', () => {
  it('לכל נוסחה בנוסחאון יש קלפים, ואין קלפים מיותרים', () => {
    expect(Object.keys(memoryCards).sort()).toEqual(slugs.filter((s) => !NOT_PLAYED.includes(s)).sort())
  })

  it('הבודק עצמו תופס טעות', () => {
    expect(evaluate('2 + 3 · (4 − 1)² / 9', () => 0)).toBe(5)
    expect(() => agrees('v = Δx / t', 't = v / Δx')).toThrow()
    expect(agrees('x = x₀ + v · t', 'v = (x − x₀) / t')).toBe(true)
  })

  it.each(Object.entries(memoryCards).filter(([, c]) => c.other))('הצורה האחרת של %s נכונה', (slug, card) => {
    expect(agrees(formulaOf(slug), card.other!)).toBe(true)
  })

  it('שני קלפים שונים לא נראים אותו דבר על לוח אחד, בכל סימון', () => {
    const notations = [toNotation({}), ...QUANTITIES.flatMap((q) => NOTATION[q].options.map((o) => toNotation({ [q]: o })))]
    for (const notation of notations) {
      for (const level of LEVELS) {
        const faces = new Map<string, string>()
        for (const pair of pool(level.id, open)) {
          const group = memoryCards[pair.slug]!.group ?? pair.slug
          for (const card of deal(level.id, [pair], createRng(1)).cards) {
            const face = card.math ? inNotation(card.value, notation) : card.value
            expect(faces.get(face) ?? group, `${level.id}: ${face}`).toBe(group)
            faces.set(face, group)
          }
        }
      }
    }
  })
})

const board = (level: 'name' | 'case' | 'other' = 'name') => deal(level, pickPairs(pool(level, open), {}, createRng(3)), createRng(4))
const at = (b: Board, slug: string, side: 'formula' | 'match') => b.cards.findIndex((c) => c.slug === slug && c.side === side)

describe('הלוח', () => {
  it('שישה זוגות, אחד מכל קבוצה', () => {
    for (let seed = 0; seed < 100; seed++) {
      for (const level of LEVELS) {
        const pairs = pickPairs(pool(level.id, open), {}, createRng(seed))
        expect(pairs).toHaveLength(PAIRS)
        expect(new Set(pairs.map((p) => memoryCards[p.slug]!.group ?? p.slug)).size).toBe(PAIRS)
        expect(deal(level.id, pairs, createRng(seed)).cards).toHaveLength(PAIRS * 2)
      }
    }
  })

  it('רק מתתי הנושאים הפתוחים', () => {
    expect(pool('name', (id) => id === 'velocity-2').map((p) => p.slug)).toEqual(['speed', 'average-speed'])
    expect(pool('name', () => false)).toEqual([])
  })

  it('מה שהתבלבלו בו חוזר, עד שלושה', () => {
    const mixups = { weight: 3, speed: 2, sin: 1, cos: 1, tan: 1 }
    for (let seed = 0; seed < 30; seed++) {
      const chosen = pickPairs(pool('name', open), mixups, createRng(seed)).map((p) => p.slug)
      expect(chosen).toEqual(expect.arrayContaining(['weight', 'speed']))
      expect(chosen).toHaveLength(PAIRS)
    }
  })

  it('זוג נכון יורד מהלוח, וזוג לא נכון נשאר מסומן עד הבחירה הבאה', () => {
    const b = board()
    const [one, two, three] = b.pairs
    const match = pick(pick(b, at(b, one!.slug, 'formula')), at(b, one!.slug, 'match'))
    expect(match.found).toEqual([one!.slug])
    expect(match.picked).toEqual([])
    // קלף שירד כבר לא נבחר
    expect(pick(match, at(b, one!.slug, 'match'))).toBe(match)
    const miss = pick(pick(match, at(b, two!.slug, 'formula')), at(b, three!.slug, 'match'))
    expect(miss.picked).toHaveLength(2)
    expect(pick(miss, at(b, two!.slug, 'match')).picked).toEqual([at(b, two!.slug, 'match')])
  })

  it('קלף מאותו צבע מחליף את הבחירה, ולחיצה נוספת מבטלת אותה', () => {
    const b = board()
    const [one, two] = b.pairs
    const first = pick(b, at(b, one!.slug, 'formula'))
    const second = pick(first, at(b, two!.slug, 'formula'))
    expect(second).toMatchObject({ picked: [at(b, two!.slug, 'formula')], mistakes: 0 })
    expect(pick(second, at(b, two!.slug, 'formula')).picked).toEqual([])
  })

  it('כל פספוס הוא טעות, והיא נרשמת על הנוסחה', () => {
    const b = board()
    const [one, two] = b.pairs
    const now = pick(pick(b, at(b, one!.slug, 'match')), at(b, two!.slug, 'formula'))
    expect(now).toMatchObject({ mistakes: 1, missed: { [two!.slug]: 1 }, last: { kind: 'miss', slug: two!.slug } })
  })
})

describe('שיא ונקודות', () => {
  const solve = (b: Board): Board => b.pairs.reduce((now, p) => pick(pick(now, at(now, p.slug, 'formula')), at(now, p.slug, 'match')), b)

  it('רצף בלי טעות מגדיל את הניקוד, ולוח מושלם נותן 600, 900 או 1,200', () => {
    expect(LEVELS.map((l) => solve(board(l.id)).score)).toEqual([600, 900, 1200])
    expect(pairPoints('name', 1)).toBe(40)
    expect(pairPoints('name', 2)).toBe(60)
    expect(pairPoints('name', 9)).toBe(160)
  })

  it('טעות מאפסת את הרצף', () => {
    const b = board()
    const [one, two, three] = b.pairs
    const first = pick(pick(b, at(b, one!.slug, 'formula')), at(b, one!.slug, 'match'))
    const wrong = pick(pick(first, at(b, three!.slug, 'formula')), at(b, two!.slug, 'match'))
    expect(wrong).toMatchObject({ streak: 0, score: 40 })
    const again = pick(pick(wrong, at(b, two!.slug, 'formula')), at(b, two!.slug, 'match'))
    expect(again).toMatchObject({ streak: 1, score: 80 })
  })

  it('השיא נשמר לכל נושא ורמה, ורק שיפור מוסיף נקודות', () => {
    const points = (scores: number[]) =>
      gameState({ [MEMORY_KEY]: scores.reduce((p, score) => afterBoard(p, { ...board(), topic: 'velocity', score }), EMPTY) }).points
    expect(afterBoard(EMPTY, solve(board())).records).toEqual({ 'all:name': 600 })
    expect(points([300])).toBe(300)
    expect(points([300, 300, 100])).toBe(300)
    expect(points([300, 600])).toBe(600)
    expect(gameState({ [MEMORY_KEY]: afterBoard(EMPTY, solve(board('case'))) })).toMatchObject({ points: 900, wins: 0, losses: 0 })
  })

  it('מי ששיחק בגרסה הראשונה לא מפסיד נקודות', () => {
    const old = { ...EMPTY, memory: { name: 0 } }
    expect(gameState({ [MEMORY_KEY]: old }).points).toBe(600)
    expect(gameState({ [MEMORY_KEY]: afterBoard(old, { ...board(), score: 240 }) }).points).toBe(600)
  })

  it('מה שהתבלבלו בו נרשם, ויורד כשמצליחים', () => {
    const b = board()
    const slug = b.pairs[0]!.slug
    const missed = afterBoard(EMPTY, solve({ ...b, missed: { [slug]: 2 } }))
    expect(missed.mixups).toEqual({ [slug]: 2 })
    expect(afterBoard(missed, solve(b)).mixups).toEqual({ [slug]: 1 })
  })
})

describe('הלוחות', () => {
  it('לוח לכל נושא שיש בו מספיק נוסחאות, ואחד שמערבב הכול', () => {
    expect(topicsToPlay(open).map((t) => t.id)).toEqual(['math', 'velocity', 'fall', 'newton', 'circle', MIXED])
    for (const topic of topicsToPlay(open)) expect(topic.levels).toHaveLength(3)
    // תת נושא אחד פתוח: אין מספיק ללוח
    expect(topicsToPlay((id) => id === 'velocity-2')).toEqual([])
    expect(topicsToPlay((id) => id.startsWith('velocity-')).map((t) => t.id)).toEqual(['velocity'])
  })

  it('בלוח של נושא יש רק נוסחאות שלו', () => {
    expect(pool('name', open, 'fall').map((p) => p.slug)).toContain('fall-speed')
    expect(pool('name', open, 'fall').map((p) => p.slug)).not.toContain('weight')
  })

  it('רמה נפתחת אחרי שמסיימים את הקודמת', () => {
    const topic = topicsToPlay(open)[1]!
    expect([isUnlocked(topic, 'name'), isUnlocked(topic, 'case')]).toEqual([true, false])
    expect(nextLevel(topic)).toBe('name')
    const records = { 'velocity:name': 200 }
    expect([isUnlocked(topic, 'case', records), isUnlocked(topic, 'other', records)]).toEqual([true, false])
    expect(nextLevel(topic, records)).toBe('case')
    expect(nextLevel(topic, { ...records, 'velocity:case': 1, 'velocity:other': 1 })).toBeNull()
  })
})
