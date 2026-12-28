import { circleConcepts, circleExplanations } from './circle'
import { motionConcepts } from './concepts'
import { fallExplanations } from './fall'
import { newtonExplanations } from './newton'
import type { Explanation } from './types'
import { velocityExplanations } from './velocity'

export type { Explanation }

/** מושגים, לפי הפרק שבו הם מופיעים בדף הנוסחאות */
export const concepts: Record<string, Explanation[]> = { velocity: motionConcepts, circle: circleConcepts }

export const explanations: Explanation[] = [...velocityExplanations, ...fallExplanations, ...newtonExplanations, ...circleExplanations, ...Object.values(concepts).flat()]

export const explanationOf = (formula: string) => explanations.find((e) => e.formula === formula)
export const findExplanation = (slug: string) => explanations.find((e) => e.slug === slug)
