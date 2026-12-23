import { skills } from '../../content/understanding/skills'

export const allUnderstanding = skills.flatMap((s) => s.items)

/** שאלות ההבנה של תת נושא, מכל הסוגים */
export const understandingOf = (subtopicId: string) => allUnderstanding.filter((i) => i.subtopicId === subtopicId)
