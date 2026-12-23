import { Formula, TextWithUnits } from '../questions/Formula'
import { written } from '../shared/notation'
import { PageHead } from '../shared/PageHead'
import { formulaSheet } from './formula-sheet'
import './practice.css'

/** דף נוסחאות אחד לכל החומר, בסימונים שבחרו בהגדרות */
export function FormulasPage() {
  return (
    <>
      <PageHead to="practice" place="תרגול" title="דף נוסחאות" />
      {formulaSheet().map((topic) => (
        <section key={topic.id} className="card sheet">
          <h2>{topic.title}</h2>
          {topic.subtopics.map((s) => (
            <div key={s.id} className="sheet-part">
              <h3>
                <a href={`#/practice/${s.id}/learn`}>{s.title}</a>
              </h3>
              {s.formulas.map((f) => (
                <div key={f.math}>
                  <p className="sheet-math">
                    <Formula math={f.math} />
                  </p>
                  <p className="muted">{f.text}</p>
                </div>
              ))}
            </div>
          ))}
          <details>
            <summary>מה כל סימן אומר</summary>
            <ul>
              {topic.symbols.map((s) => (
                <li key={s.sign}>
                  <b dir="ltr">{written(s.sign)}</b>: {s.meaning}
                  {s.unit && <TextWithUnits text={`, ב${s.unit}`} />}
                </li>
              ))}
            </ul>
          </details>
        </section>
      ))}
    </>
  )
}
