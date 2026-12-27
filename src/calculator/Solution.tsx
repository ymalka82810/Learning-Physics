import { linearSystem, quadratic } from './equations'
import { shownResult } from './line'
import { Value } from './Value'

export type Mode = 'calc' | 'quadratic' | 'system'
export interface Answer {
  name: string
  value: number
}

/** מספר שלילי בתוך נוסחה מוצג בסוגריים */
const inBrackets = (n: number) => (n < 0 ? `(${shownResult(n)})` : shownResult(n))
const note = (text: string) => (
  <span className="muted" dir="rtl">
    {text}
  </span>
)

/** הפתרון של המשוואה, ומה שאפשר להעתיק ממנו. values: המקדמים, undefined בשדה שעוד לא שלם */
export function solutionOf(mode: 'quadratic' | 'system', values: (number | undefined)[], asParts: boolean) {
  const answers: Answer[] = []
  const full = values.every((v) => v !== undefined) ? (values as number[]) : null
  const roots = () => (
    <div className="calc-roots">
      {answers.map((answer) => (
        <span key={answer.name}>
          <span>{answer.name} =</span>
          <Value value={answer.value} asParts={asParts} />
        </span>
      ))}
    </div>
  )

  if (mode === 'system') {
    if (!full) return { answers, view: note('כתבו את ששת המספרים. אם חסר נעלם באחת המשוואות, כתבו 0.') }
    const found = linearSystem(full as number[] & { length: 6 })
    if (found === 'none') return { answers, view: note('אין פתרון: שתי המשוואות סותרות זו את זו.') }
    if (found === 'many') return { answers, view: note('אין פתרון יחיד: שתי המשוואות אומרות אותו דבר.') }
    answers.push({ name: 'x', value: found.x }, { name: 'y', value: found.y })
    return { answers, view: roots() }
  }

  if (!full) return { answers, view: note('כתבו את a, b ו־c. אם חסר איבר, כתבו 0.') }
  const [a, b, c] = full as [number, number, number]
  const solved = quadratic(a, b, c)
  if (!solved) return { answers, view: note('כש־a הוא 0 זו לא משוואה ריבועית.') }
  const names = solved.roots.length === 1 ? ['x'] : ['x₁', 'x₂']
  answers.push(...solved.roots.map((value, i) => ({ name: names[i]!, value })))
  return {
    answers,
    view: (
      <>
        {/* הנוסחה עם המספרים, כדי שיראו איך מגיעים לפתרון */}
        <div className="calc-formula">
          <span>x =</span>
          <span className="calc-frac">
            <span>
              −{inBrackets(b)} ± √({shownResult(solved.discriminant)})
            </span>
            <span>2·{inBrackets(a)}</span>
          </span>
        </div>
        {answers.length ? roots() : note('אין פתרון ממשי, כי מה שבתוך השורש שלילי.')}
      </>
    ),
  }
}
