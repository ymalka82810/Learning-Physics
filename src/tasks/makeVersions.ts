import { createRng, newSeed, type Rng } from '../questions/random'
import { showAnswer } from '../questions/engine'
import { wrongAnswers } from './choices'
import { solve } from './chain/engine'
import { topicOf } from './chain/topics'
import type { ChainItem, Field, Step } from './chain/types'
import { GRAVITY, lawOf } from './laws'
import { groupsOf, relink } from './parts'
import { slotsOf } from './slots'
import { questionOf, type Item, type LawItem } from './tasks'

/*
 * גרסאות של מבחן: אותו סיפור, אותם סעיפים ואותו סדר, עם מספרים אחרים.
 * המורה רואה את כולן עם התשובות לפני השליחה, ויכול לשנות בהן מספרים.
 */

export const MOST = 5

/** מספר אחר, באותו סדר גודל ובאותה צורה: 40 הופך ל־35 או 50, ו־0.2 ל־0.15 */
function vary(rng: Rng, value: number, unit: string, name: string): number {
  // אפס אומר ״אין״ או ״ממנוחה״, וזה חלק מהסיפור
  if (value === 0) return 0
  const [sign, size] = [Math.sign(value), Math.abs(value)]
  if (unit === '°') return size % 90 === 0 ? value : sign * choose(rng, [size - 15, size - 10, size - 5, size + 5, size + 10, size + 15].filter((d) => d > 0 && d < 360 && Math.floor(d / 90) === Math.floor(size / 90) && d % 90 !== 0), size)
  const digits = String(size).split('.')[1]?.length ?? 0
  const grid = /מקדם/.test(name) ? 0.05 : size >= 100 ? 10 : size >= 20 ? 5 : size >= 10 && digits === 0 ? 2 : digits ? 10 ** -digits : size <= 3 ? 0.5 : 1
  const options = [0.5, 0.6, 0.7, 0.8, 0.9, 1.1, 1.2, 1.3, 1.5, 1.75, 2].map((k) => Number((Math.round((size * k) / grid) * grid).toFixed(4))).filter((d) => d > 0 && d !== size)
  return sign * choose(rng, options, size)
}
const choose = (rng: Rng, options: number[], or: number) => (options.length ? options[Math.floor(rng() * options.length)]! : or)

const varyFields = (rng: Rng, fields: Field[], values: Record<string, number>) => {
  const next = { ...values }
  // חלק מהמספרים נשארים, כדי שהגרסאות יהיו דומות ברמה
  for (const x of fields) if (!x.pick && next[x.key] !== undefined) next[x.key] = vary(rng, next[x.key]!, x.unit, x.name)
  // הסטטי לא קטן מהקינטי, אם אצל המורה זה היה כך
  for (const [mus, mu] of [['mus', 'mu'], ['mus0', 'mu0']] as const)
    if (values[mus] !== undefined && values[mus]! >= values[mu]! && next[mus]! < next[mu]!) [next[mus], next[mu]] = [next[mu]!, next[mus]!]
  return next
}

function varyStep(rng: Rng, topicId: string, step: Step): Step {
  const topic = topicOf(topicId)!
  // התשובות השגויות שהמורה כתב מתאימות רק למספרים שלו
  const { wrong: _, ...rest } = step
  const next: Step = { ...rest }
  if (step.type === 'change' && step.change) {
    const change = topic.changes.find((c) => c.id === step.change!.id)
    if (change) next.change = { ...step.change, values: varyFields(rng, change.fields, step.change.values) }
  }
  if (step.end) {
    const end = topic.ends.find((e) => e.id === step.end!.id)
    if (end?.unit) next.end = { ...step.end, value: vary(rng, step.end.value, end.unit, end.name) }
  }
  if (step.whatif) next.whatif = { ...step.whatif, value: step.whatif.how === 'times' ? choose(rng, [2, 3, 4].filter((k) => k !== step.whatif!.value), 2) : vary(rng, step.whatif.value, topic.fields.find((x) => (x.state ?? x.key) === step.whatif!.key)?.unit ?? '', '') }
  return next
}

/** הכול באותה שאלה מחושב, ואותם שדות תשובה כמו בגרסה של המורה */
const sound = (items: Item[], like: Item[]) =>
  items.every((_, i) => {
    const [mine, his] = [slotsOf(items, i), slotsOf(like, i)]
    return mine.length > 0 && mine.length === his.length && mine.every((slot, k) => slot.key.split('@')[0] === his[k]!.key.split('@')[0] && !slot.marks === !his[k]!.marks && (!slot.marks || slot.value === his[k]!.value) && Math.sign(slot.value) === Math.sign(his[k]!.value))
  })
/** כמה ספרות מיותרות יש בתשובות. מעדיפים מספרים נוחים */
const mess = (items: Item[]) => items.flatMap((_, i) => slotsOf(items, i)).reduce((sum, slot) => sum + (Math.abs(slot.value * 2 - Math.round(slot.value * 2)) < 1e-6 ? 0 : Math.abs(slot.value * 100 - Math.round(slot.value * 100)) < 1e-6 ? 1 : 2), 0)
const print = (items: Item[]) => items.flatMap((_, i) => slotsOf(items, i).map((slot) => showAnswer(slot.value))).join('|')

const TRIES = 150
/** אילו סעיפים שואלים על רגע שעבר, ובאילו הגוף נשאר במנוחה. בגרסה אחרת זה לא יכול להשתנות, כי תשובה במילים כמו ״לא יזוז״ נשארת אותה תשובה */
const looksBack = (topic: string, items: ChainItem[]) => solve({ ...items[0]!.start!, topic }, items.map((item) => item.step), 10).map((s) => `${s.past ? 1 : 0}${s.before.rest ?? ''}${s.warn ? '!' : ''}`).join()
function varyChain(rng: Rng, group: ChainItem[], taken: Set<string>): ChainItem[] | null {
  const start = group[0]!.start!
  const topic = topicOf(start.topic)
  // גרף שהמורה צייר לא משתנה לבד
  if (!topic || start.points) return null
  let best: { items: ChainItem[]; score: number } | null = null
  for (let i = 0; i < TRIES && best?.score !== 0; i++) {
    const values = varyFields(rng, topic.fields, start.values)
    const items = group.map((item, k): ChainItem => ({ ...item, seed: newSeed(), step: varyStep(rng, start.topic, item.step), ...(k === 0 && { start: { ...start, values } }) }))
    if (taken.has(print(items)) || !sound(items, group) || looksBack(topic.id, items) !== looksBack(topic.id, group)) continue
    const score = mess(items)
    if (!best || score < best.score) best = { items, score }
  }
  return best && best.items
}

function varyLaw(rng: Rng, item: LawItem): LawItem | null {
  const law = lawOf(item.law)
  if (!law || /\d/.test(item.text)) return null
  const before = questionOf(item)?.answer
  for (let i = 0; i < 40; i++) {
    const values = { ...item.values }
    for (const x of law.quantities) if (x.sign !== GRAVITY && x.sign !== item.find && !item.from?.[x.sign] && values[x.sign] !== undefined) values[x.sign] = vary(rng, values[x.sign]!, x.unit, x.name)
    const next: LawItem = { ...item, values, wrong: null }
    const answer = questionOf(next)?.answer
    if (answer === undefined || !Number.isFinite(answer) || before === undefined || showAnswer(answer) === showAnswer(before) || Math.sign(answer) !== Math.sign(before)) continue
    return item.wrong ? { ...next, wrong: wrongAnswers(answer, Object.values(values), item.seed) } : next
  }
  return null
}

/** בונה count גרסאות נוספות */
export function makeVersions(items: Item[], count: number, seed: number): Item[][] {
  const rng = createRng(seed)
  const taken = groupsOf(items).map((group) => new Set([print(pick(items, group))]))
  return Array.from({ length: count }, () => {
    const next = groupsOf(items).flatMap((group, n): Item[] => {
      const list = pick(items, group)
      const first = list[0]!
      if (first.kind === 'site') return [otherSite(first, taken[n]!)]
      const made = first.kind === 'chain' ? varyChain(rng, list as ChainItem[], taken[n]!) : list.map((item) => (item.kind === 'own' && item.by === 'law' ? (varyLaw(rng, item) ?? item) : item))
      if (made) taken[n]!.add(print(made))
      return made ?? list
    })
    return relink(next)
  })
}
const pick = (items: Item[], at: number[]) => at.map((i) => items[i]!)
function otherSite(item: Extract<Item, { kind: 'site' }>, taken: Set<string>): Item {
  for (let i = 0; i < 20; i++) {
    const next = { ...item, seed: newSeed() }
    if (taken.has(print([next]))) continue
    taken.add(print([next]))
    return next
  }
  return item
}

/** מה המורה צריך לדעת על שאלה כשיש גרסאות, או null */
export function versionNote(items: Item[], group: number[], versions: Item[][]): string | null {
  const list = pick(items, group)
  const first = list[0]!
  const same = versions.some((version) => print(pick(version, group)) === print(list))
  if (same) return 'המספרים בשאלה הזאת זהים בכל הגרסאות.'
  const text = list.map((item) => (item.kind === 'chain' ? [item.start?.story, item.step.note, item.step.words?.text] : item.kind === 'own' ? [item.text, item.stem?.text] : []).join(' ')).join(' ')
  if (/\d/.test(text)) return 'בטקסט שכתבתם יש מספרים, והם לא משתנים בין הגרסאות. בדקו שהם מתאימים לכולן.'
  const image = list.some((item) => (item.kind === 'chain' ? item.start?.image : item.kind === 'own' && (item.image || item.stem?.image)))
  return image && first.kind !== 'site' ? 'התמונה זהה בכל הגרסאות. אם כתובים בה מספרים, הם יתאימו רק לגרסה 1.' : null
}

/** מספר שאפשר לשנות בגרסה */
export interface Num {
  at: number
  path: 'start' | 'change' | 'end' | 'whatif' | 'law'
  key: string
  name: string
  unit: string
  value: number
}
export function numbersOf(items: Item[], group: number[]): Num[] {
  return group.flatMap((at): Num[] => {
    const item = items[at]!
    if (item.kind === 'own' && item.by === 'law') {
      const law = lawOf(item.law)
      return law ? law.quantities.filter((x) => x.sign !== item.find && x.sign !== GRAVITY && !item.from?.[x.sign]).map((x) => ({ at, path: 'law', key: x.sign, name: x.name, unit: x.unit, value: item.values[x.sign]! })) : []
    }
    if (item.kind !== 'chain') return []
    const topic = topicOf((items[group[0]!] as ChainItem).start!.topic)!
    const fields = (path: 'start' | 'change', list: Field[], values: Record<string, number>) => list.filter((x) => !x.pick).map((x): Num => ({ at, path, key: x.key, name: x.name, unit: x.unit, value: values[x.key]! }))
    const { step, start } = item
    const change = topic.changes.find((c) => c.id === step.change?.id)
    const end = topic.ends.find((e) => e.id === step.end?.id)
    return [
      ...(start ? fields('start', topic.fields, start.values) : []),
      ...(step.type === 'change' && change ? fields('change', change.fields, step.change!.values) : []),
      ...(end?.unit ? [{ at, path: 'end' as const, key: '', name: `הקטע מסתיים ${end.name}`, unit: end.unit, value: step.end!.value }] : []),
      ...(step.type === 'whatif' && step.whatif ? [{ at, path: 'whatif' as const, key: '', name: 'הערך ב״מה אם״', unit: '', value: step.whatif.value }] : []),
    ]
  })
}
export function setNumber(items: Item[], { at, path, key }: Num, value: number): Item[] {
  return relink(
    items.map((item, i): Item => {
      if (i !== at) return item
      if (item.kind === 'own' && item.by === 'law') {
        const next = { ...item, values: { ...item.values, [key]: value } }
        const answer = item.wrong && questionOf(next)?.answer
        return answer ? { ...next, wrong: wrongAnswers(answer, Object.values(next.values), item.seed) } : next
      }
      if (item.kind !== 'chain') return item
      const { step, start } = item
      if (path === 'start') return { ...item, start: { ...start!, values: { ...start!.values, [key]: value } } }
      if (path === 'change') return { ...item, step: { ...step, change: { ...step.change!, values: { ...step.change!.values, [key]: value } } } }
      if (path === 'end') return { ...item, step: { ...step, end: { ...step.end!, value } } }
      return { ...item, step: { ...step, whatif: { ...step.whatif!, value } } }
    }),
  )
}
