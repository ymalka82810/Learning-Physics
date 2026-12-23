import type { Step } from '../questions/types'
import type { Mission, Part } from './mission'

/** 1 קלה, 2 בינונית, 3 קשה, 4 מאתגרת */
export type Level = 1 | 2 | 3 | 4

/** סעיף אחד אחרי החלוקה לרמות: אילו צעדים הוא כולל, לפי המזהה שלהם, ובאיזו רמה */
export interface Group {
  level: Level
  steps: string[]
  /** רק כשהניסוח של הצעד האחרון לא עומד לבדו. asks: הניסוחים המקוריים של כל הצעדים */
  ask?: (asks: Record<string, string>) => string
}

/**
 * מחלק את הצעדים של שלב לסעיפים לפי הרמה. סעיף עם כמה צעדים שואל רק את השאלה של האחרון,
 * והפתרון שלו עובר על כולם. extra: צעדים שקיימים רק בסעיפים של הרמה העליונה.
 */
export function regroup(mission: Mission, groups: readonly Group[], extra: readonly Part[] = []): Mission {
  const sections = mission.sections!
  const all = [...sections.parts, ...extra]
  const step = (id: string) => {
    const found = all.find((p) => p.id === id)
    if (!found) throw new Error(`${mission.templateId}: אין צעד ${id}`)
    return found
  }
  const parts: Part[] = groups.map(({ level, steps, ask }) => {
    const own = steps.map(step)
    const last = own.at(-1)!
    // תוצאה קודמת אפשר להציג רק אם היא התשובה של סעיף קודם, ולא צעד שנבלע בתוכו
    const shown = groups.slice(0, groups.findIndex((g) => g.steps === steps)).map((g) => g.steps.at(-1)!)
    const uses = [...new Set(own.flatMap((p) => p.uses ?? []))].filter((id) => shown.includes(id))
    return {
      ...last,
      weight: level,
      uses: uses.length > 0 ? uses : undefined,
      ask: ask ? (n) => ask(Object.fromEntries(own.map((p) => [p.id, p.ask(n)]))) : last.ask,
      hint: (n) => [...new Set(own.map((p) => p.hint(n)))].join(' אחר כך: '),
      solution: (n) => own.flatMap((p) => p.solution(n) as Step[]),
    }
  })
  // הציור כולו מותר אחרי הסעיף שבו נגמר הצעד שהתיר אותו קודם
  let { whole } = sections
  if (whole) {
    const needed = sections.parts.slice(0, whole).map((p) => p.id)
    const done = needed.map((id) => groups.findIndex((g) => g.steps.includes(id)))
    whole = done.includes(-1) ? undefined : Math.max(...done) + 1
  }
  return { ...mission, sections: { ...sections, parts, whole } }
}
