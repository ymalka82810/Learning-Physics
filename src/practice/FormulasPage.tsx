import { usePreview } from '../account/preview'
import { Formula, TextWithUnits } from '../questions/Formula'
import { said, written } from '../shared/notation'
import { PageHead } from '../shared/PageHead'
import { Loading } from '../nerdy/Loading'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { formulaSheet } from './formula-sheet'
import './practice.css'
import { concepts, explanationOf, findExplanation } from '../../content/explain'
import { more, moreOf } from '../../content/explain/more'
import { ExplainPage } from './ExplainPage'
import { Empty, Framed } from '../shared/Framed'
import { FoldArrow } from '../shared/FoldArrow'

/** הפרק שפתוח בדף, כדי שבחזרה מהסבר הוא יהיה פתוח כמו שהשאירו */
let opened: string | undefined

/** דף נוסחאות אחד לכל החומר, בסימונים של הכיתה. slug: ההסבר שפתוח מתוך הדף */
export function FormulasPage({ slug }: { slug?: string }) {
  const plan = useStudyPlan()
  // הנוסחאות שנוספו לזריקה משופעת ולתנועה מעגלית: מה שלא מסומן open, בינתיים רק אצל מנהלי האתר
  const preview = usePreview()
  const explanation = slug && (preview || !more.some((e) => e.slug === slug && !e.open)) ? findExplanation(slug) : undefined
  if (explanation) return <ExplainPage key={slug} explanation={explanation} />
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
          <details
            key={topic.id}
            className="card sheet"
            name="sheet"
            open={opened === topic.id}
            onToggle={(e) => {
              if (e.currentTarget.open) opened = topic.id
              else if (opened === topic.id) opened = undefined
            }}
          >
            <summary>
              {topic.title}
              <FoldArrow />
            </summary>
            {topic.subtopics.map((s) => (
              <div key={s.id} className="sheet-part">
                <h3>
                  <a href={`#/practice/${s.id}/learn`}>{s.title}</a>
                </h3>
                {[...s.formulas, ...moreOf(s.id).filter((e) => preview || e.open).map((e) => ({ math: e.formula, text: e.text }))].map((f) => {
                  const page = explanationOf(f.math) ?? more.find((e) => e.formula === f.math)
                  const shown = (
                    <>
                      <p className="sheet-math">
                        <Formula math={f.math} />
                      </p>
                      <p className="muted">{said(f.text)}</p>
                    </>
                  )
                  return page ? (
                    <a key={f.math} className="sheet-link" href={`#/practice/formulas/${page.slug}`}>
                      {shown}
                      <small>להסבר ולהדגמה</small>
                    </a>
                  ) : (
                    <div key={f.math}>{shown}</div>
                  )
                })}
              </div>
            ))}
            {concepts[topic.id] && (
              <div className="sheet-part">
                <h4>מושגים, עם הסבר והדגמה</h4>
                <div className="actions">
                  {concepts[topic.id]!.map((c) => (
                    <a key={c.slug} className="button small" href={`#/practice/formulas/${c.slug}`}>
                      {c.title}
                    </a>
                  ))}
                </div>
              </div>
            )}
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
