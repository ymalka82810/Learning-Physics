import { describe, expect, it } from 'vitest'
import { explanationOf } from '../content/explain'
import { memoryCards, NOT_PLAYED } from '../content/memory'
import { gameState, memoryPoints } from '../src/game/rules'
import { formulaSheet } from '../src/practice/formula-sheet'
import { EMPTY } from '../src/practice/mastery'
import { afterBoard, deal, done, flip, LEVELS, MEMORY_KEY, PAIRS, pickPairs, pool, type Board } from '../src/practice/memory'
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

describe('התוכן של משחק הזיכרון', () => {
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

  it('זוג נכון נשאר פתוח, וזוג לא נכון נסגר בהקשה הבאה', () => {
    const b = board()
    const [one, two] = b.pairs
    const match = flip(flip(b, at(b, one!.slug, 'formula')), at(b, one!.slug, 'match'))
    expect(match.found).toEqual([one!.slug])
    expect(match.open).toEqual([])
    const miss = flip(flip(match, at(b, two!.slug, 'formula')), at(b, b.pairs[2]!.slug, 'match'))
    expect(miss.open).toHaveLength(2)
    // עוד לא ראו את בן הזוג, ולכן זה ניחוש ולא טעות
    expect(miss.mistakes).toBe(0)
    expect(flip(miss, at(b, two!.slug, 'match')).open).toEqual([at(b, two!.slug, 'match')])
  })

  it('פספוס של זוג שכבר ראו הוא טעות', () => {
    const b = board()
    const [one, two] = b.pairs
    let now = flip(flip(b, at(b, one!.slug, 'match')), at(b, two!.slug, 'match'))
    now = flip(flip(now, at(b, one!.slug, 'formula')), at(b, two!.slug, 'formula'))
    expect(now.mistakes).toBe(1)
    expect(now.missed).toEqual({ [one!.slug]: 1 })
  })
})

describe('שיא ונקודות', () => {
  const solve = (b: Board, mistakes = 0): Board => ({
    ...b.pairs.reduce((now, p) => flip(flip(now, at(now, p.slug, 'formula')), at(now, p.slug, 'match')), b),
    mistakes,
  })

  it('לוח שלם נגמר, והשיא הוא הכי מעט טעויות', () => {
    const b = solve(board(), 3)
    expect(done(b)).toBe(true)
    const first = afterBoard(EMPTY, b)
    expect(first.memory).toEqual({ name: 3 })
    expect(afterBoard(first, solve(board(), 6)).memory).toEqual({ name: 3 })
    expect(afterBoard(first, solve(board(), 0)).memory).toEqual({ name: 0 })
    expect(first.answered).toBe(0)
  })

  it('נקודות רק על שיפור', () => {
    expect([memoryPoints('name', 0), memoryPoints('name', 4), memoryPoints('name', 9)]).toEqual([600, 400, 200])
    expect(memoryPoints('other', 1)).toBe(1200)
    const points = (mistakes: number[]) => gameState({ [MEMORY_KEY]: mistakes.reduce((p, m) => afterBoard(p, solve(board(), m)), EMPTY) }).points
    expect(points([3])).toBe(400)
    expect(points([3, 3, 8])).toBe(400)
    expect(points([3, 0])).toBe(600)
    expect(gameState({ [MEMORY_KEY]: afterBoard(EMPTY, solve(board('case'))) })).toMatchObject({ points: 900, wins: 0, losses: 0 })
  })

  it('לוח קטן לא נותן נקודות', () => {
    const small = deal('name', pool('name', (id) => id === 'velocity-2'), createRng(1))
    expect(afterBoard(EMPTY, solve(small)).memory).toBeUndefined()
  })

  it('מה שהתבלבלו בו נרשם, ויורד כשמצליחים', () => {
    const b = board()
    const slug = b.pairs[0]!.slug
    const missed = afterBoard(EMPTY, solve({ ...b, missed: { [slug]: 2 } }))
    expect(missed.mixups).toEqual({ [slug]: 2 })
    expect(afterBoard(missed, solve(b)).mixups).toEqual({ [slug]: 1 })
  })
})
