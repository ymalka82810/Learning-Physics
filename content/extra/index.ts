import { fallBonus, fallPractice, fallVariants } from './fall'
import { forceBonus, forcePractice, forceVariants } from './forces'
import { storyBonus } from './story-bonus'
import { storyVariants } from './story-variants'
import { extraVelocity } from './velocity'

/** שאלות שיש רק בתרגול, בלי שלב במפה */
export const extras = [...extraVelocity, ...fallPractice, ...forcePractice]

/** שאלות בסגנון הספר שהן גם שלב במפה, כולל אתגרי הבונוס */
export const stageExtras = [...storyVariants, ...storyBonus, ...fallVariants, ...fallBonus, ...forceVariants, ...forceBonus]
