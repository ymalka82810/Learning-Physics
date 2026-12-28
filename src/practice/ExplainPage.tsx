import { useMemo, useState } from 'react'
import { findExplanation, type Explanation } from '../../content/explain'
import { fuller, type FullStep } from '../../content/explain/fuller'
import { symbolsFor } from '../../content/explain/symbols'
import { usePreview } from '../account/preview'
import { SceneView } from '../engine/SceneView'
import { loadSkins } from '../engine/vehicles'
import { formatNumber } from '../questions/engine'
import { Formula, TextWithUnits } from '../questions/Formula'
import { said, written } from '../shared/notation'
import { PageHead } from '../shared/PageHead'
import './practice.css'

const rounded = (x: number) => formatNumber(Math.round(x * 100) / 100 || 0)

/** הסבר מפורט לנוסחה או למושג: מה זה, איך מגיעים לזה, והדגמה */
export function ExplainPage({ explanation }: { explanation: Explanation }) {
  const { title, formula, what, how, life, see } = explanation
  // הפיתוח המפורט מוצג בינתיים רק למנהלי האתר
  const preview = usePreview()
  const longer = preview ? fuller[explanation.slug] : undefined
  const steps: FullStep[] = longer?.how ?? how
  const symbols = preview ? symbolsFor(explanation) : []
  return (
    <>
      <PageHead to="practice/formulas" place="דף נוסחאות" title={title} came />
      <article className="explain">
        {formula && (
          <p className="card formula-big">
            <Formula math={formula} />
          </p>
        )}
        <h2>מה זה אומר</h2>
        {what.map((text) => (
          <p key={text}>
            <TextWithUnits text={text} />
          </p>
        ))}
        <h2>איך מגיעים לזה</h2>
        {symbols.length > 0 && (
          <ul className="card explain-symbols">
            <li>
              <strong>מה זה מה</strong>
            </li>
            {symbols.map(([sign, meaning]) => (
              <li key={sign}>
                <b dir="ltr">{written(sign)}</b>: <TextWithUnits text={meaning!} />
              </li>
            ))}
          </ul>
        )}
        <ol className="card explain-steps">
          {steps.map((step) => (
            <li key={step.text + step.math}>
              <TextWithUnits text={step.text} />
              {step.figure && <Figure draw={step.figure} />}
              {[step.math, ...(step.then ?? [])].map(
                (math) =>
                  math && (
                    <p key={math} className="explain-math">
                      <Formula math={math} />
                    </p>
                  ),
              )}
            </li>
          ))}
        </ol>
        <h2>הדגמה</h2>
        <Demo key={explanation.slug} explanation={explanation} />
        <h2>בחיים</h2>
        <p>{said(life)}</p>
        {see && (
          <>
            <h2>קשור לזה</h2>
            <div className="actions">
              {see.map((slug) => (
                <a key={slug} className="button small" href={`#/practice/formulas/${slug}`}>
                  {findExplanation(slug)!.title}
                </a>
              ))}
            </div>
          </>
        )}
      </article>
    </>
  )
}

/** שרטוט שלא זז, בתוך צעד של הפיתוח */
function Figure({ draw }: { draw: NonNullable<FullStep['figure']> }) {
  const scene = useMemo(draw, [draw])
  return <SceneView scene={scene} revealed skins={NO_SKINS} />
}

const NO_SKINS = {}

/** מחוונים, שורת החישוב עם המספרים, וציור שמשתנה איתם */
function Demo({ explanation }: { explanation: Explanation }) {
  const { demo } = explanation
  const [numbers, setNumbers] = useState(() => Object.fromEntries(Object.entries(demo.inputs).map(([key, i]) => [key, i.start])))
  const scene = useMemo(() => demo.scene(numbers), [demo, numbers])
  const [skins] = useState(() => ({}) as Parameters<typeof loadSkins>[0])
  return (
    <div className="card">
      {Object.entries(demo.inputs).map(([key, i]) => (
        <label key={key}>
          <span>
            {said(i.name)}: <strong>{formatNumber(numbers[key]!)}</strong> <TextWithUnits text={i.unit} />
          </span>
          <input type="range" dir="ltr" min={i.min} max={i.max} step={i.step} value={numbers[key]} onChange={(e) => setNumbers({ ...numbers, [key]: Number(e.target.value) })} />
        </label>
      ))}
      <p className="explain-math" aria-live="polite">
        <Formula math={demo.line(numbers, rounded(demo.value(numbers)))} />
      </p>
      <SceneView scene={scene} revealed skins={skins} />
      <p className="muted">{said(demo.watch)}</p>
    </div>
  )
}

