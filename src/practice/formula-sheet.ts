import { topics } from '../../content/topics'
import type { Lesson } from '../questions/types'

export interface SheetTopic {
  id: string
  title: string
  subtopics: { id: string; title: string; formulas: Lesson['formulas'] }[]
  symbols: Lesson['symbols']
}

/** כל הנוסחאות של כל החומר, לפי פרקים. נוסחה שחוזרת בכמה נושאים מופיעה פעם אחת, וסימן פעם אחת בכל פרק */
export function formulaSheet(): SheetTopic[] {
  const seen = new Set<string>()
  return topics.map((topic) => {
    const symbols = new Map<string, Lesson['symbols'][number]>()
    const subtopics = topic.subtopics.flatMap((s) => {
      if (s.templates.length === 0) return []
      for (const symbol of s.lesson.symbols) if (!symbols.has(symbol.sign)) symbols.set(symbol.sign, symbol)
      const formulas = s.lesson.formulas.filter((f) => !seen.has(f.math) && seen.add(f.math))
      return formulas.length > 0 ? [{ id: s.id, title: s.title, formulas }] : []
    })
    return { id: topic.id, title: topic.title, subtopics, symbols: [...symbols.values()] }
  })
}
