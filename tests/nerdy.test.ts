import { afterEach, describe, expect, it, vi } from 'vitest'
import { failNotes, loadingLines, nerdyNotes, timedNotes, topicNotes } from '../content/nerdy'
import { covers, draw, fails, idOf, loading, nextFail, nextNote, notes, openNotes, recall, timed } from '../src/nerdy/bag'
import { playable } from '../src/study/plan'

const topicLines = Object.values(topicNotes).flatMap((g) => g.lines).map((text) => ({ text, theme: 'topic' }))
const everything = [...notes, ...topicLines, ...fails, ...loading, ...timedNotes.flatMap((g) => g.lines).map((text) => ({ text, theme: 'time' }))]

function fakeStorage(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start))
  vi.stubGlobal('localStorage', { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v) })
}
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('הבדיחות עצמן', () => {
  it('יש הרבה, ואין כפילויות', () => {
    expect(notes.length).toBeGreaterThanOrEqual(120)
    expect(failNotes.length).toBeGreaterThanOrEqual(15)
    const plain = everything.map((l) => l.text.replace(/[^א-תa-z0-9]/gi, ''))
    expect(plain.filter((t, i) => plain.indexOf(t) !== i)).toEqual([])
    expect(new Set(everything.map((l) => idOf(l.text))).size).toBe(everything.length)
  })
  it('הנוסח נקי: בלי רווחים מיותרים, ועם סימן בסוף', () => {
    for (const { text } of [...notes, ...topicLines, ...fails]) {
      expect(text).toMatch(/[.?!״]$/)
      expect(text).toBe(text.trim().replace(/ {2,}/g, ' '))
    }
    // אחרי משפט טעינה מוסיפים שלוש נקודות
    for (const { text } of loading) expect(text).toMatch(/[א-תa-z0-9]$/)
    expect(loadingLines.length).toBeGreaterThanOrEqual(30)
  })
  it('נוסחה עטופה, כדי שלא תתהפך בתוך עברית', () => {
    for (const { text } of everything) expect(text.replace(/\u2066.*?\u2069/g, '')).not.toMatch(/=|\d (m|s|kg|N|km)\b/)
  })
})

describe('הבחירה', () => {
  const play = (lines: typeof notes, times: number) => {
    const seen: string[] = []
    return Array.from({ length: times }, () => {
      const line = draw(lines, seen)
      const id = idOf(line.text)
      if (seen.includes(id)) seen.splice(seen.indexOf(id), 1)
      seen.push(id)
      return line
    })
  }
  it('שום משפט לא חוזר עד שראו את כולם, וגם אחר כך עובר זמן', () => {
    const shown = play(notes, notes.length * 3).map((l) => l.text)
    expect(new Set(shown.slice(0, notes.length)).size).toBe(notes.length)
    shown.forEach((text, i) => {
      const before = shown.lastIndexOf(text, i - 1)
      if (i > 0 && before >= 0) expect(i - before).toBeGreaterThanOrEqual(Math.floor(notes.length / 2))
    })
  })
  it('לא שניים מאותו נושא ברצף, כשיש ברירה', () => {
    const shown = play(notes, notes.length / 2)
    shown.forEach((line, i) => i > 0 && expect(line.theme).not.toBe(shown[i - 1]!.theme))
  })
  it('משפט חדש מוצג לפני מה שכבר ראו', () => {
    const seen = notes.slice(1).map((l) => idOf(l.text))
    expect(draw(notes, seen)).toBe(notes[0])
  })
})

describe('שעה ותאריך', () => {
  const at = (month: number, day: number, hour = 12) => timed(new Date(2026, month - 1, day, hour))
  it('ביום מיוחד רק המשפט שלו', () => {
    for (const [month, day] of [[3, 14], [4, 1], [7, 20], [12, 25]] as const) {
      expect(at(month, day, 23)).toMatchObject({ special: true, lines: [{}] })
      expect(at(month, day + 1).special).toBe(false)
    }
  })
  it('לילה, בוקר, ראשון ושישי', () => {
    // 6 בינואר 2026 הוא יום שלישי
    expect(at(1, 6, 10).lines).toEqual([])
    for (const hour of [2, 7, 12, 15, 20]) expect(at(1, 6, hour).lines.length).toBeGreaterThan(0)
    // חמישי אחר הצהריים ומוצאי שבת
    expect(at(1, 8, 17).lines.some((l) => l.text.startsWith('חמישי'))).toBe(true)
    expect(at(1, 10, 22).lines.some((l) => l.text.startsWith('שבוע טוב'))).toBe(true)
    expect(at(1, 10, 20).lines.some((l) => l.text.startsWith('שבוע טוב'))).toBe(false)
    expect(at(1, 6, 2).lines.length).toBeGreaterThan(0)
    expect(at(1, 6, 7).lines.length).toBeGreaterThan(0)
    expect(at(1, 4).lines[0]!.text).toContain('יום ראשון')
    expect(at(1, 9).lines[0]!.text).toContain('יום שישי')
  })
  it('משפט של תאריך מופיע, ולא חוזר מיד', () => {
    fakeStorage()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const day = new Date(2026, 11, 25, 12)
    expect(nextNote(null, day)).toContain('ניוטון')
    expect(openNotes(null, '2026-12-25').map((l) => l.text)).toContain(nextNote(null, day))
  })
})

describe('הזיכרון במכשיר', () => {
  it('זוכר בין מסכים, ולכל סוג לחוד', () => {
    fakeStorage()
    const quiet = new Date(2026, 0, 6, 10)
    const shown = Array.from({ length: notes.length }, () => nextNote(undefined, quiet))
    expect(new Set(shown).size).toBe(notes.length)
    nextFail()
    expect(recall('nerdy-notes')).toHaveLength(notes.length)
    expect(recall('nerdy-fails')).toHaveLength(1)
  })
  it('אחסון פגום או חסום לא מפיל את האתר', () => {
    for (const bad of ['{', '5', 'null', '[1,{}]']) {
      fakeStorage({ 'nerdy-notes': bad })
      expect(nextNote().length).toBeGreaterThan(0)
    }
    const blocked = () => {
      throw new Error('blocked')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })
    expect(nextNote().length).toBeGreaterThan(0)
  })
  it('משפט שנמחק מהרשימה נשכח', () => {
    fakeStorage({ 'nerdy-fails': '["nothere"]' })
    nextFail()
    expect(recall('nerdy-fails')).not.toContain('nothere')
  })
})

it('כל נושא מספיק גדול כדי לא להרגיש חוזר', () => {
  for (const lines of Object.values(nerdyNotes)) expect(lines.length).toBeGreaterThanOrEqual(9)
})

describe('בדיחות לפי נושא', () => {
  const texts = (lines: { text: string }[]) => lines.map((l) => l.text)
  const has = (plan: Parameters<typeof openNotes>[0], group: string) => texts(openNotes(plan, '2026-12-28')).includes(topicNotes[group]!.lines[0]!)

  it('רק מה שהמורה פתח, ומה שנפתח בתאריך עתידי מחכה', () => {
    const plan = { on: true, opens: { 'newton-8': '2026-12-01', 'circle-2': '2026-12-29' } }
    expect(has(plan, 'friction')).toBe(true)
    for (const closed of ['forces', 'incline', 'circle', 'velocity', 'energy']) expect(has(plan, closed)).toBe(false)
  })
  it('newton-10 לא פותח את בדיחות newton-1', () => {
    expect(has({ on: true, opens: { 'newton-10': '2026-12-01' } }, 'forces')).toBe(false)
  })
  it('בלי ציר לימוד הכול פתוח, חוץ מנושאים שעוד לא באתר', () => {
    for (const [name, { opens }] of Object.entries(topicNotes)) {
      expect(has(null, name), name).toBe(playable.some((s) => covers(opens, s.id)))
    }
    expect(has(null, 'energy')).toBe(false)
  })
  it('עד שהציר נטען רק כלליות', () => {
    expect(openNotes(undefined, '2026-12-28')).toBe(notes)
  })
  it('לכל תת נושא באתר יש בדיחות, חוץ ממתמטיקה שהבדיחות שלה כלליות', () => {
    const groups = Object.values(topicNotes)
    expect(playable.filter((s) => !s.id.startsWith('math') && !groups.some((g) => covers(g.opens, s.id))).map((s) => s.id)).toEqual([])
    for (const g of groups) expect(g.lines.length).toBeGreaterThanOrEqual(6)
  })
})
