import { forceChains, forceStages } from './chained-forces'
import { circleChains } from './circle-chains'
import { circleMixed } from './circle-mixed'
import { motionPractice, motionStages } from './chained-motion'
import { fallBonus, fallPractice, fallVariants } from './fall'
import { forceBonus, forcePractice, forceVariants } from './forces'
import { frictionBonus, frictionPractice, frictionVariants } from './friction'
import { storyBonus } from './story-bonus'
import { storyVariants } from './story-variants'
import { twoAccelerations } from './two-accelerations'
import { extraVelocity } from './velocity'

/** שאלות שיש רק בתרגול, בלי שלב במפה */
export const extras = [...extraVelocity, ...fallPractice, ...forcePractice, ...frictionPractice, ...motionPractice, ...forceChains]

/** שאלות בסגנון הספר שהן גם שלב במפה, כולל אתגרי הבונוס */
export const stageExtras = [...storyVariants, ...storyBonus, ...twoAccelerations, ...fallVariants, ...fallBonus, ...forceVariants, ...forceBonus, ...frictionVariants, ...frictionBonus, ...motionStages, ...forceStages, ...circleChains, ...circleMixed]
