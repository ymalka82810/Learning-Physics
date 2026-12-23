import { formatNumber as f, isClose } from '../questions/engine'
import type { Question } from '../questions/types'
import type { Scene, Tried } from './scene'

/*
 * ״לראות מה התשובה עושה״: אחרי תשובה שגויה מוסיפים לציור את מה שהיה קורה לפיה.
 * כל ציור מפרט ב־tries אילו גדלים הוא יודע להראות, ומוצג רק כשהתשובה הנכונה היא אחד מהם,
 * כדי שלעולם לא יוצג דבר שלא מתאים לשאלה.
 */

/** היחידה כמו שהיא כתובה בשאלה. יחידה אחרת (קמ״ש, ניוטון) לא מוצגת */
const UNITS: Record<string, Tried['unit']> = {
  מטר: 'm',
  מטרים: 'm',
  שניות: 's',
  'מטר לשנייה': 'mps',
  'מטר לשנייה בריבוע': 'mps2',
}

/** הגודל שהשאלה שואלת עליו, אם הציור יודע להראות אותו */
export function triedOf({ scene, unit, answer }: Pick<Question, 'scene' | 'unit' | 'answer'>): Tried | null {
  const wanted = UNITS[unit]
  return scene?.tries?.find((t) => t.unit === wanted && t.value !== 0 && isClose(t.value, answer)) ?? null
}

/** אותו ציור, עם מה שהתשובה given הייתה עושה. null כשאין מה להראות, או כשהמספר לא הגיוני לציור */
export function consequence(question: Pick<Question, 'scene' | 'unit' | 'answer'>, given: number): { scene: Scene; text: string } | null {
  const tried = triedOf(question)
  if (!tried || !(given > 0) || given > tried.value * 4) return null
  const base = question.scene!
  return {
    scene: {
      ...base,
      draw(c, view) {
        base.draw(c, view)
        c.save()
        tried.draw(c, view, given)
        c.restore()
      },
    },
    text: `${tried.say(f(given))}. הציור מראה מה היה קורה לפי זה.`,
  }
}
