import { detailed, lettersOf, type Shown } from './detail'
import type { Step } from './types'

/** הפתרון כמו שמציגים אותו: מפורט, ובלי השורות הקצרות שהפירוט מחליף */
export function shownSteps(solution: Step[]): { steps: Shown[]; letters: [string, string][] } {
  const full = solution.filter((step) => !step.basic)
  return { steps: detailed(full), letters: lettersOf(full) }
}
