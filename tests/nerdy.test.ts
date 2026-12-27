import { afterEach, describe, expect, it, vi } from 'vitest'
import { failNotes, loadingLines, nerdyNotes, timedNotes } from '../content/nerdy'
import { draw, fails, idOf, loading, nextFail, nextNote, notes, recall, timed } from '../src/nerdy/bag'

const everything = [...notes, ...fails, ...loading, ...timedNotes.flatMap((g) => g.lines).map((text) => ({ text, theme: 'time' }))]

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
    for (const { text } of [...notes, ...fails]) {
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
    expect(at(1, 6).lines).toEqual([])
    expect(at(1, 6, 2).lines.length).toBeGreaterThan(0)
    expect(at(1, 6, 7).lines.length).toBeGreaterThan(0)
    expect(at(1, 4).lines[0]!.text).toContain('יום ראשון')
    expect(at(1, 9).lines[0]!.text).toContain('יום שישי')
  })
  it('משפט של תאריך מופיע, ולא חוזר מיד', () => {
    fakeStorage()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const day = new Date(2026, 11, 25, 12)
    expect(nextNote(day)).toContain('ניוטון')
    expect(notes.map((l) => l.text)).toContain(nextNote(day))
  })
})

describe('הזיכרון במכשיר', () => {
  it('זוכר בין מסכים, ולכל סוג לחוד', () => {
    fakeStorage()
    const quiet = new Date(2026, 0, 6, 12)
    const shown = Array.from({ length: notes.length }, () => nextNote(quiet))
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
