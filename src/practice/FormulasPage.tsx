import { Formula, TextWithUnits } from '../questions/Formula'
import { said, written } from '../shared/notation'
import { PageHead } from '../shared/PageHead'
import { Loading } from '../nerdy/Loading'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { formulaSheet } from './formula-sheet'
import './practice.css'
import { Empty, Framed } from '../shared/Framed'
import { FoldArrow } from '../shared/FoldArrow'

/** דף נוסחאות אחד לכל החומר, בסימונים של הכיתה */
export function FormulasPage() {
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const day = dayOf()
  const sheet = formulaSheet((id) => isStudied(plan, id, day))
  return (
    <>
      <PageHead to="practice" place="תרגול" title="דף נוסחאות" />
      {sheet.length === 0 && <Empty picture="graph">עוד לא נפתחו נושאים בכיתה.</Empty>}
      <Framed>
        {sheet.map((topic) => (
          // שם משותף: פתיחה של פרק סוגרת את מה שהיה פתוח
          <details key={topic.id} className="card sheet" name="sheet">
            <summary>
              {topic.title}
              <FoldArrow />
            </summary>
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
                    <p className="muted">{said(f.text)}</p>
                  </div>
                ))}
              </div>
            ))}
            <div className="sheet-part">
              <h4>מה כל סימן אומר</h4>
              <ul>
                {topic.symbols.map((s) => (
                  <li key={s.sign}>
                    <b dir="ltr">{written(s.sign)}</b>: {said(s.meaning)}
                    {s.unit && <TextWithUnits text={`, ב${s.unit}`} />}
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
      </Framed>
    </>
  )
}
