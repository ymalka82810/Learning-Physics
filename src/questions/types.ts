import type { Scene } from '../engine/scene'
import type { Rng } from './random'

export type Difficulty = 'easy' | 'medium' | 'hard' | 'challenge'
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'challenge']
export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  easy: 'קלה',
  medium: 'בינונית',
  hard: 'קשה',
  challenge: 'מאתגרת',
}

export type Numbers = Record<string, number>

export interface Step {
  text: string
  /** שורת חישוב, מוצגת משמאל לימין */
  math?: string
}

/** טעות נפוצה: אם התלמיד עונה את הערך הזה, הוא מקבל הסבר ממוקד. */
export interface Mistake {
  value: number
  explain: string
}

/** מה שכותבים עבור כל שאלה. המספרים נבחרים ב־numbers, וכל השאר מחושב מהם. */
export interface Template<N extends Numbers = Numbers> {
  id: string
  difficulty: Difficulty
  numbers: (rng: Rng) => N
  text: (n: N) => string
  unit: string
  answer: (n: N) => number
  hint: (n: N) => string
  solution: (n: N) => Step[]
  mistakes?: (n: N) => Mistake[]
  scene?: (n: N) => Scene
}

export interface Subtopic {
  id: string
  title: string
  templates: Template[]
}

export interface Topic {
  id: string
  title: string
  subtopics: Subtopic[]
}

/** שאלה מוכנה להצגה, אחרי שנבחרו המספרים. */
export interface Question {
  templateId: string
  seed: number
  difficulty: Difficulty
  numbers: Numbers
  text: string
  unit: string
  answer: number
  hint: string
  solution: Step[]
  mistakes: Mistake[]
  scene?: Scene
}

/** עוזר לכתיבת תבנית עם טיפוסים מדויקים למספרים שלה. */
export function template<N extends Numbers>(definition: Template<N>): Template {
  return definition as unknown as Template
}
