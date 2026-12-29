import { circleConcepts, circleExplanations } from './circle'
import { motionConcepts } from './concepts'
import { fallExplanations } from './fall'
import { more } from './more'
import { newtonExplanations } from './newton'
import type { Explanation } from './types'
import { velocityExplanations } from './velocity'

export type { Explanation }

/** מושגים, לפי הפרק שבו הם מופיעים בדף הנוסחאות */
export const concepts: Record<string, Explanation[]> = { velocity: motionConcepts, circle: circleConcepts }

export const explanations: Explanation[] = [...velocityExplanations, ...fallExplanations, ...newtonExplanations, ...circleExplanations, ...Object.values(concepts).flat()]

export const explanationOf = (formula: string) => explanations.find((e) => e.formula === formula)
/** גם נוסחאות שעוד לא נפתחו לכולם (more.ts). הדף מחליט אם להציג אותן */
export const findExplanation = (slug: string): Explanation | undefined => explanations.find((e) => e.slug === slug) ?? more.find((e) => e.slug === slug)
