import { usePreview } from '../account/preview'
import { detailed, lettersOf, type Shown } from './detail'
import type { Step } from './types'

/** הפתרון כמו שמציגים אותו. הפירוט המלא מוצג בינתיים רק למנהלי האתר */
export function useSteps(steps: Step[]): { steps: Shown[]; letters: [string, string][] } {
  const preview = usePreview()
  if (!preview) return { steps: steps.filter((step) => !step.extra), letters: [] }
  const full = steps.filter((step) => !step.basic)
  return { steps: detailed(full), letters: lettersOf(full) }
}
