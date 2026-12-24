import { useRef, useState } from 'react'
import { Picker } from '../../src/play/Picker'
import { Confirm } from '../../src/shared/Confirm'
import {
  BODIES,
  by,
  changeName,
  diagnose,
  emptyStart,
  example,
  f,
  givens,
  newSection,
  newSettings,
  q,
  questionText,
  solve,
  versionStart,
  wrongOptions,
  type AskId,
  type Change,
  type Gender,
  type End,
  type Quiz,
  type Section,
  type Settings,
  type Start,
  type TopicId,
} from './model'
import { Live } from './demo'
import { Cards, Head, Help, Main, Num, pointAt, sectionName, Say, Steps, StoryCard, Timeline, Toggle, toNumber, Unit } from './ui'

export type TeacherScreen =
  | { at: 'home' }
  | { at: 'topic' }
  | { at: 'start' }
  | { at: 'kind'; edit?: number }
  | { at: 'section'; draft: Section; edit?: number }
  | { at: 'question' }
  | { at: 'settings' }
  | { at: 'send' }
  | { at: 'sent' }
  | { at: 'results' }

interface Props {
  quiz: Quiz
  setQuiz: (q: Quiz) => void
  screen: TeacherScreen
  go: (s: TeacherScreen) => void
  seeAsStudent: () => void
}

export function Teacher(props: Props) {
  const { quiz, setQuiz, screen, go } = props
  const { start, sections, settings } = quiz
  const solved = solve(start, sections, settings.g)
  const problem = solved.find((s) => s.problem)?.problem ?? null
  const set = (more: Partial<Settings>) => setQuiz({ ...quiz, settings: { ...settings, ...more } })
  const step = (n: number) => go({ at: n === 0 ? 'question' : 'settings' })

  if (screen.at === 'home')
    return (
      <>
        <Head title="מבחנים" />
        <Help>כותבים שאלה, בוחרים מועד, בודקים ושולחים. שום דבר לא מגיע לתלמידים לפני שלוחצים ״לשלוח״.</Help>
        <Main
          label={sections.length ? 'להמשיך את המבחן שהתחלתם' : 'לכתוב שאלה'}
          onClick={() => go({ at: sections.length ? 'question' : 'topic' })}
          second={
            <button type="button" className="button wide" onClick={() => go({ at: 'results' })}>
              לראות איך נראות תוצאות
            </button>
          }
        />
        <section className="card">
          <h2>רק רוצים להסתכל?</h2>
          <p className="muted">ממלאים שאלה לדוגמה, ואפשר לשנות בה הכול.</p>
          {(['motion', 'forces'] as const).map((t) => (
            <button
              key={t}
              type="button"
              className="button wide"
              onClick={() => {
                setQuiz(example(t))
                go({ at: 'question' })
              }}
            >
              {t === 'motion' ? 'דוגמה: רכב שמאיץ, בולם ומאיץ שוב' : 'דוגמה: ארגז, כוח אופקי וחיכוך'}
            </button>
          ))}
        </section>
      </>
    )

  if (screen.at === 'topic')
    return (
      <>
        <Head back={() => go({ at: 'home' })} note="שאלה חדשה" title="על מה השאלה?" />
        <Steps now={0} to={step} />
        <Cards<TopicId>
          options={[
            { value: 'motion', name: 'תנועה', about: 'מהירות ותאוצה: מאיץ, בולם, ממשיך, עוצר.' },
            { value: 'forces', name: 'כוחות וחיכוך', about: 'מסה, כוח ומשטח. מהכוחות יוצאת התאוצה, ומהתאוצה התנועה.' },
          ]}
          onPick={(topic) => {
            setQuiz({ start: emptyStart(topic), sections: [], settings: newSettings() })
            go({ at: 'start' })
          }}
        />
        <p className="muted">בהדגמה יש שני נושאים. באתר יהיו אותם מסכים לכל הנושאים.</p>
      </>
    )

  if (screen.at === 'start') return <StartForm quiz={quiz} setQuiz={setQuiz} back={() => go({ at: sections.length ? 'question' : 'topic' })} next={() => go(sections.length ? { at: 'question' } : { at: 'kind' })} />

  if (screen.at === 'kind') {
    const pick = (type: Section['type']) => {
      const draft = newSection(type)
      if (type === 'change') draft.change = { kind: start.topic === 'motion' ? 'accel' : 'mu', ...(start.topic === 'motion' ? { a: 2 } : { mu: 0.1, mus: 0.2 }) } as Change
      if (type === 'whatif') {
        draft.asks = [start.topic === 'forces' ? 'massOld' : 'words']
        draft.words = { text: 'אם התאוצה תוכפל, מה יקרה למהירות בסוף אותו זמן (כשיוצאים ממנוחה)?', options: ['תוכפל פי 2', 'תגדל פי 4', 'לא תשתנה'], right: 0 }
      }
      go({ at: 'section', draft })
    }
    return (
      <>
        <Head back={() => go({ at: sections.length ? 'question' : 'start' })} note={sectionName(sections.length)} title="מה קורה בסעיף?" />
        <Steps now={0} to={step} />
        <Cards
          options={[
            { value: 'ask' as const, name: 'שואלים', about: `ה${start.body} ${by(start, 'ממשיך', 'ממשיכה', 'ממשיכים')} כמו עכשיו, ושואלים ${by(start, 'עליו', 'עליה', 'עליהם')}.` },
            { value: 'change' as const, name: 'משהו משתנה', about: start.topic === 'motion' ? `${by(start, 'מתחיל', 'מתחילה', 'מתחילים')} להאיץ, לבלום או לנסוע במהירות קבועה. ומשם ממשיכים.` : 'הכוח, החיכוך או המסה משתנים. ומשם ממשיכים.' },
            { value: 'whatif' as const, name: 'מה אם', about: 'שאלה על אפשרות אחרת, למשל ״איזו מסה הייתה נותנת את אותה תאוצה?״. הסיפור לא משתנה.' },
          ]}
          onPick={pick}
        />
      </>
    )
  }

  if (screen.at === 'section')
    return (
      <SectionForm
        key={screen.draft.id}
        quiz={quiz}
        initial={screen.draft}
        edit={screen.edit}
        back={() => go(screen.edit === undefined ? { at: 'kind' } : { at: 'question' })}
        save={(section) => {
          const next = [...sections]
          next[screen.edit ?? next.length] = section
          setQuiz({ ...quiz, sections: next })
          go({ at: 'question' })
        }}
      />
    )

  if (screen.at === 'question')
    return (
      <>
        <Head back={() => go({ at: 'home' })} note="מבחן חדש" title="השאלה" />
        <Steps now={0} to={step} />
        <Help>כאן רואים את כל השאלה, כולל התשובות. את התשובות רואים רק אתם.</Help>
        <section className="card">
          <h2>ההתחלה</h2>
          <StoryCard start={start} g={settings.g} solved={solved} />
          <button type="button" className="button small" onClick={() => go({ at: 'start' })}>
            לערוך את ההתחלה
          </button>
        </section>
        {sections.map((s, i) => (
          <section key={s.id} className="card" data-bad={solved[i]!.problem ? true : undefined}>
            <h2>{sectionName(i)}</h2>
            {s.live && <Live start={start} section={s} solved={solved[i]!} />}
            <p>
              <Say text={questionText(start, s, solved[i]!)} />
            </p>
            {solved[i]!.problem && (
              <p className="feedback wrong">
                <Say text={solved[i]!.problem!} />
              </p>
            )}
            <p className="answers">
              {s.asks.includes('words') ? (
                <span>
                  התשובה: <Say text={s.words.options[s.words.right]!} />
                </span>
              ) : (
                solved[i]!.answers.map((a) => (
                  <span key={a.key}>
                    <Say text={a.label} />: <bdi dir="ltr">
                      <b>{f(a.value)}</b> <Unit u={a.unit} />
                    </bdi>
                  </span>
                ))
              )}
            </p>
            {s.recap && <p className="muted">לפני הסעיף התלמיד יקבל את הערכים הנכונים עד כאן.</p>}
            <div className="actions">
              <button type="button" className="button small" onClick={() => go({ at: 'section', draft: s, edit: i })}>
                לערוך
              </button>
              <Confirm label="להסיר" className="button small delete" title={`להסיר את ${sectionName(i)}?`} action="כן, להסיר" onConfirm={async () => setQuiz({ ...quiz, sections: sections.filter((x) => x.id !== s.id) })}>
                <p>{i < sections.length - 1 ? 'הסעיפים שאחריו יחושבו מחדש, והתשובות שלהם יכולות להשתנות.' : 'הסעיף יימחק.'}</p>
              </Confirm>
            </div>
          </section>
        ))}
        <button type="button" className="button add-wide wide" onClick={() => go({ at: 'kind' })}>
          + להוסיף {sectionName(sections.length)}
        </button>
        {sections.length > 0 && <Timeline solved={solved} kinds={sections.map((s) => s.type)} />}
        <Main label="השאלה מוכנה, להגדרות" why={!sections.length ? 'צריך לפחות סעיף אחד.' : problem ? 'יש סעיף שלא אפשרי. הוא מסומן באדום.' : null} onClick={() => go({ at: 'settings' })} />
      </>
    )

  if (screen.at === 'settings')
    return (
      <>
        <Head back={() => go({ at: 'question' })} note="מבחן חדש" title="הגדרות" />
        <Steps now={1} to={step} />
        <Help>הכול כבר מוגדר. משנים רק מה שרוצים.</Help>
        <section className="card task-form">
          <label>
            שם המבחן (לא חובה)
            <input maxLength={80} value={settings.title} placeholder="מבחן 24.12" onChange={(e) => set({ title: e.target.value })} />
          </label>
          <Picker label="כמה זמן יש לתלמיד, מרגע שהתחיל" value={String(settings.minutes)} options={['15', '30', '45', '60', '90'].map((m) => ({ value: m, name: `${m} דקות` }))} onChange={(m) => set({ minutes: Number(m) })} />
          <div className="due">
            <label>
              נפתח ביום
              <input type="date" value={settings.opens} onChange={(e) => set({ opens: e.target.value })} />
            </label>
            <label>
              ננעל ביום
              <input type="date" value={settings.due} onChange={(e) => set({ due: e.target.value })} />
            </label>
          </div>
          <p className="muted">בלי תאריכים: נפתח מיד ונשאר פתוח.</p>
          {start.topic === 'forces' && <Picker dir="ltr" label="עם איזה g מחשבים" value={String(settings.g)} options={['10', '9.8', '9.81'].map((g) => ({ value: g, name: `g = ${g}` }))} onChange={(g) => set({ g: Number(g) })} />}
        </section>

        <section className="card task-form">
          <h2>ניקוד</h2>
          <Picker
            label="תלמיד טעה בסעיף, והמשיך נכון מהתשובה שלו"
            value={settings.carried}
            options={[
              { value: 'keep', name: 'לא מאבד ניקוד על ההמשך' },
              { value: 'deduct', name: 'מאבד ניקוד גם על ההמשך' },
            ]}
            onChange={(carried) => set({ carried })}
          />
          <p className="feedback hint">{settings.carried === 'keep' ? 'שימו לב: תלמיד עם טעות נגררת לא יאבד ניקוד על הסעיפים שאחריה.' : 'שימו לב: טעות אחת בתחילת השאלה תוריד ניקוד גם בכל מה שאחריה.'}</p>
          <Picker label="כמה מותר לסטות מהתשובה (עיגולים)" value={String(settings.tolerance)} options={['1', '2', '3', '5'].map((p) => ({ value: p, name: `${p}%` }))} onChange={(p) => set({ tolerance: Number(p) })} />
        </section>

        {sections.some((s) => s.recap) && (
          <section className="card task-form">
            <h2>אחרי שתלמיד רואה ערכים נכונים</h2>
            <p className="muted">יש סעיף שמתחיל ב״ידוע כי...״. מותר אז לחזור ולתקן את הסעיפים שלפניו?</p>
            <Cards
              value={settings.change}
              options={[
                { value: 'lock' as const, name: 'לא, הם ננעלים', about: 'לפני הסעיף התלמיד מקבל אזהרה. מי שכתב 8 כשהתשובה 10, נשאר עם 8.' },
                { value: 'allow' as const, name: 'כן, מותר לתקן', about: 'מי שכתב 8 רואה את ה־10, חוזר, מתקן ומקבל ניקוד, גם אם לא ידע לחשב.' },
              ]}
              onPick={(change) => set({ change })}
            />
          </section>
        )}

        <section className="card task-form">
          <h2>נגד העתקות</h2>
          <p className="muted">השאלות והסעיפים תמיד נשארים באותו סדר.</p>
          <Toggle label="לערבב את התשובות לבחירה" on={settings.shuffle} set={(shuffle) => set({ shuffle })} off="כולם רואים את התשובות באותו סדר." onText="כל תלמיד רואה את אותן תשובות בסדר אחר. ״אחר״ נשאר אחרון." />
          <Toggle
            label="כמה גרסאות עם מספרים שונים"
            on={settings.versions > 1}
            set={(on) => set({ versions: on ? 3 : 1 })}
            off="כולם מקבלים את המספרים שהקלדתם."
            onText="כל תלמיד מקבל באקראי אחת מהגרסאות. לשכן יכולה להיות תשובה אחרת. את כל הגרסאות תראו לפני השליחה."
          />
          {settings.versions > 1 && <Picker label="כמה גרסאות" value={String(settings.versions)} options={['2', '3', '4', '5'].map((n) => ({ value: n, name: n }))} onChange={(n) => set({ versions: Number(n) })} />}
        </section>

        <section className="card task-form">
          <h2>עזרה לתלמידים</h2>
          <Toggle label="לאפשר נוסחאות" on={settings.hints} set={(hints) => set({ hints })} off="התלמידים עונים בלי דף נוסחאות." onText="בכל סעיף יש כפתור ״נוסחאות״." />
        </section>
        <Main label="להמשיך לבדיקה" onClick={() => go({ at: 'send' })} />
      </>
    )

  if (screen.at === 'send')
    return (
      <>
        <Head back={() => go({ at: 'settings' })} note="מבחן חדש" title="בדיקה ושליחה" />
        <Steps now={2} to={step} />
        <Help>עוברים פעם אחת, ואז שולחים. עדיין אף תלמיד לא רואה כלום.</Help>
        <section className="card">
          <h2>{settings.title || 'מבחן 24.12'}</h2>
          <dl className="facts">
            {[
              ['למי', 'כיתה ד׳ (לדוגמה)'],
              ['מה', `שאלה אחת, ${sections.length} סעיפים`],
              ['כמה זמן', `${settings.minutes} דקות`],
              ['נפתח', settings.opens || 'מיד'],
              ['ננעל', settings.due || 'בלי הגבלה'],
              ['טעות נגררת', settings.carried === 'keep' ? 'לא מורידה ניקוד' : 'מורידה ניקוד'],
              ['גרסאות', settings.versions > 1 ? String(settings.versions) : 'אחת'],
              ['ערבוב תשובות', settings.shuffle ? 'כן' : 'לא'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <button type="button" className="button wide" onClick={props.seeAsStudent}>
          לעשות את המבחן כמו תלמיד
        </button>
        {Array.from({ length: settings.versions }, (_, n) => {
          const vs = versionStart(start, n)
          const vSolved = solve(vs, sections, settings.g)
          return (
            <section key={n} className="card">
              <h2>{settings.versions > 1 ? (n === 0 ? 'גרסה 1: המספרים שלכם' : `גרסה ${n + 1}`) : 'התשובות'}</h2>
              {settings.versions > 1 && <p className="muted">
                  <Say text={givens(vs, settings.g).slice(1).join(' ')} />
                </p>}
              <ol className="keylist">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <b>{sectionName(i)}</b>
                    <span className="answers">
                      {vSolved[i]!.problem ? (
                        <span>
                          <Say text={vSolved[i]!.problem!} />
                        </span>
                      ) : s.asks.includes('words') ? (
                        <span>
                          <Say text={s.words.options[s.words.right]!} />
                        </span>
                      ) : (
                        vSolved[i]!.answers.map((a) => (
                          <span key={a.key}>
                            <Say text={a.label} />: <bdi dir="ltr">
                      <b>{f(a.value)}</b> <Unit u={a.unit} />
                    </bdi>
                          </span>
                        ))
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
        <div className="builder-foot">
          <Confirm label="לשלוח לכיתה ד׳" className="button primary big" title="לשלוח את המבחן?" action="כן, לשלוח" onConfirm={async () => go({ at: 'sent' })}>
            <p>התלמידים יראו אותו {settings.opens ? `מהתאריך ${settings.opens}` : 'מיד'}. את השאלות אי אפשר לשנות אחרי שמישהו התחיל.</p>
          </Confirm>
        </div>
      </>
    )

  if (screen.at === 'sent')
    return (
      <>
        <Head title="המבחן נשלח" />
        <p className="feedback right">כיתה ד׳ רואה אותו עכשיו. זו הדגמה, ולכן שום דבר לא נשלח באמת.</p>
        <Main label="לראות את התוצאות" onClick={() => go({ at: 'results' })} />
      </>
    )

  return <Results quiz={{ ...example('motion'), settings }} back={() => go({ at: 'home' })} />
}

/** המצב ההתחלתי: סיפור, גוף ונתונים */
function StartForm({ quiz, setQuiz, back, next }: { quiz: Quiz; setQuiz: (q: Quiz) => void; back: () => void; next: () => void }) {
  const { start, settings } = quiz
  const forces = start.topic === 'forces'
  const keys = forces ? (['x0', 'v0', 'm', 'F', 'mus', 'mu'] as const) : (['x0', 'v0', 'a'] as const)
  const [text, setText] = useState(() => Object.fromEntries(keys.map((k) => [k, String(start[k])])))
  const info = { x0: ['מיקום התחלתי', 'm'], v0: ['מהירות התחלתית (0 = ממנוחה)', 'm/s'], a: ['תאוצה', 'm/s²'], m: ['מסה', 'kg'], F: ['כוח אופקי', 'N'], mus: ['מקדם החיכוך הסטטי (כשהגוף במנוחה)', ''], mu: ['מקדם החיכוך הקינטי (כשהגוף זז)', ''] } as const
  const [custom, setCustom] = useState(() => !BODIES.some(([n]) => n === start.body))
  /** שם מהרשימה שנשאר בסיפור אחרי שהחליפו את מי שזז */
  const stale = BODIES.map(([n]) => n).find((n) => n !== start.body && new RegExp(`(^|[^א-ת])[הולב]?${n}($|[^א-ת])`).test(start.story))
  const update = (next: Partial<Start>) => setQuiz({ ...quiz, start: { ...start, ...next } })
  const bad = !start.body.trim() ? 'כתבו איזה גוף נע.' : keys.some((k) => Number.isNaN(toNumber(text[k]!))) ? 'צריך למלא את כל המספרים.' : forces && !(start.m > 0) ? 'המסה צריכה להיות גדולה מאפס.' : forces && (start.mu < 0 || start.mus < 0) ? 'מקדם חיכוך לא יכול להיות שלילי.' : forces && start.v0 < 0 ? 'בשאלת כוחות בהדגמה, המהירות ההתחלתית לא יכולה להיות שלילית.' : null
  return (
    <>
      <Head back={back} note="שאלה חדשה" title="ההתחלה" />
      <Steps now={0} to={() => {}} />
      <Help>מה התלמיד יודע לפני סעיף א׳.</Help>
      <section className="card task-form">
        <label>
          הסיפור
          <textarea rows={3} value={start.story} placeholder={forces ? 'למשל: ארגז מונח על משטח אופקי.' : 'למשל: רכב נוסע בכביש ישר.'} onChange={(e) => update({ story: e.target.value })} />
        </label>
        {stale && <p className="feedback wrong">בסיפור עוד כתוב ״{stale}״, ועכשיו בחרתם ״{start.body}״. כדאי לתקן את הסיפור.</p>}
        <Picker
          label="איזה גוף נע?"
          value={custom ? 'other' : start.body}
          options={[...BODIES.map(([name]) => ({ value: name, name })), { value: 'other', name: 'משהו אחר, אכתוב בעצמי' }]}
          onChange={(name) => {
            const known = BODIES.find(([n]) => n === name)
            setCustom(!known)
            update(known ? { body: known[0], gender: known[1] } : { body: '' })
          }}
        />
        {custom && (
          <>
            <label>
              השם
              <input value={start.body} maxLength={20} placeholder="למשל: מונית" onChange={(e) => update({ body: e.target.value })} />
            </label>
            <Picker<Gender>
              label="איך כותבים עליו?"
              value={start.gender}
              options={[
                { value: 'm', name: 'זכר: הוא מאיץ' },
                { value: 'f', name: 'נקבה: היא מאיצה' },
                { value: 'p', name: 'רבים: הם מאיצים' },
              ]}
              onChange={(gender) => update({ gender })}
            />
          </>
        )}
      </section>
      <section className="card task-form">
        <h2>הנתונים</h2>
        {forces && <p className="muted">למשטח חלק כותבים 0 בשני המקדמים. בדרך כלל הסטטי גדול מהקינטי.</p>}
        {keys.map((k) => (
          <Num
            key={k}
            id={k}
            label={info[k][0]}
            unit={info[k][1]}
            text={text[k]!}
            onText={(t) => {
              setText({ ...text, [k]: t })
              if (!Number.isNaN(toNumber(t))) update({ [k]: toNumber(t) })
            }}
          />
        ))}
        {forces && start.mus < start.mu && <p className="feedback wrong">המקדם הסטטי קטן מהקינטי. זה לא המצב הרגיל, כדאי לבדוק.</p>}
      </section>
      <h2>כך התלמיד יראה את זה</h2>
      <section className="as-student">
        <StoryCard start={start} g={settings.g} />
      </section>
      <Main label={quiz.sections.length ? 'לשמור את ההתחלה' : 'להמשיך לסעיף א׳'} why={bad} onClick={next} />
    </>
  )
}

const changeValue = (c: Change) => (c.kind === 'accel' || c.kind === 'brake' ? c.a : c.kind === 'force' ? c.F : c.kind === 'mu' ? c.mu : c.kind === 'mass' ? c.m : 0)
const makeChange = (kind: Change['kind'], n: number): Change =>
  kind === 'accel' || kind === 'brake' ? { kind, a: n } : kind === 'force' ? { kind, F: n } : kind === 'mu' ? { kind, mu: n, mus: n } : kind === 'mass' ? { kind, m: n } : ({ kind } as Change)

/** סעיף אחד: מה משתנה, עד מתי, מה שואלים ואיך עונים. הכול עם תשובה חיה */
function SectionForm({ quiz, initial, edit, back, save }: { quiz: Quiz; initial: Section; edit?: number; back: () => void; save: (s: Section) => void }) {
  const { start, settings, sections } = quiz
  const forces = start.topic === 'forces'
  const at = edit ?? sections.length
  const [s, setS] = useState(initial)
  const [changeText, setChangeText] = useState(String(changeValue(initial.change)))
  const [musText, setMusText] = useState(String(initial.change.kind === 'mu' ? initial.change.mus : 0.2))
  const [endText, setEndText] = useState(initial.end.kind === 'stop' ? '' : String(initial.end.value))
  const [timesText, setTimesText] = useState(initial.times.join(', '))
  const [showWhy, setShowWhy] = useState(false)
  const reason = useRef<HTMLParagraphElement>(null)
  const set = (more: Partial<Section>) => setS({ ...s, ...more })
  const all = [...sections.slice(0, at), s]
  const solved = solve(start, all, settings.g)[at]!
  const words = s.asks.includes('words')
  const state = solve(start, sections.slice(0, at), settings.g).at(-1)?.after

  type Ask = { value: AskId; name: string }
  const mine: Ask = { value: 'words', name: 'שאלה משלי, עם תשובות שאני כותב' }
  const groups: [title: string, asks: Ask[]][] =
    s.type === 'whatif'
      ? [
          ...(forces
            ? [
                [
                  'להחזיר את התאוצה הקודמת',
                  [
                    { value: 'massOld', name: 'איזו מסה תחזיר אותה' },
                    { value: 'forceOld', name: 'איזה כוח יחזיר אותה' },
                  ],
                ] as [string, Ask[]],
              ]
            : []),
          ['שאלה במילים', [mine]],
        ]
      : [
          [
            'זמן',
            [
              { value: 'dt', name: 'משך הקטע' },
              { value: 't', name: 'הזמן מתחילת התנועה' },
            ],
          ],
          [
            'מיקום והעתק',
            [
              { value: 'x', name: 'מיקום בסוף' },
              { value: 'dx', name: 'העתק' },
              { value: 'xList', name: 'העתק בכמה זמנים' },
            ],
          ],
          [
            'מהירות',
            [
              { value: 'v', name: 'מהירות בסוף' },
              { value: 'avg', name: 'מהירות ממוצעת' },
            ],
          ],
          [forces ? 'תאוצה וכוחות' : 'תאוצה', [{ value: 'a', name: 'תאוצה' }, ...(forces ? [{ value: 'friction', name: 'כוח החיכוך' } as Ask] : [])]],
          ['שאלה במילים', [mine]],
        ]
  const pick = (ask: AskId) => {
    if (s.type === 'whatif') return set({ asks: [ask] })
    if (ask === 'words') return set({ asks: words ? [] : ['words'], mode: 'choice' })
    const rest = s.asks.filter((a) => a !== 'words')
    set({ asks: rest.includes(ask) ? rest.filter((a) => a !== ask) : [...rest, ask] })
  }

  const why =
    (s.type === 'change' && s.change.kind !== 'steady' && Number.isNaN(toNumber(changeText)) ? 'כמה? צריך מספר.' : null) ??
    (s.change.kind === 'mu' && s.type === 'change' && Number.isNaN(s.change.mus) ? 'כמה המקדם הסטטי? צריך מספר.' : null) ??
    (s.type === 'change' && ((s.change.kind === 'mu' && (s.change.mu < 0 || s.change.mus < 0)) || (s.change.kind === 'mass' && s.change.m <= 0)) ? 'מסה חייבת להיות גדולה מאפס, ומקדם חיכוך לא יכול להיות שלילי.' : null) ??
    (s.type !== 'whatif' && s.end.kind !== 'stop' && Number.isNaN(toNumber(endText)) ? 'מתי הקטע מסתיים? צריך מספר.' : null) ??
    (s.asks.length === 0 ? 'עוד לא בחרתם מה שואלים.' : null) ??
    (words && (!s.words.text.trim() || s.words.options.filter((o) => o.trim()).length < 2 || !s.words.options[s.words.right]?.trim()) ? 'כתבו שאלה, לפחות שתי תשובות, וסמנו את הנכונה.' : null) ??
    solved.problem

  const changes: Change['kind'][] = forces ? ['force', 'mu', 'mass'] : ['accel', 'brake', 'steady']
  const changeUnit: Partial<Record<Change['kind'], string>> = { accel: 'm/s²', brake: 'm/s²', force: 'N', mass: 'kg', mu: '' }
  const ends: { value: End['kind']; name: string; group: string }[] = [
    { value: 'time', name: 'לאחר משך זמן', group: 'לפי זמן' },
    { value: 'atTime', name: 'בזמן מסוים מתחילת התנועה', group: 'לפי זמן' },
    { value: 'dist', name: 'לאחר מרחק מסוים', group: 'לפי מיקום' },
    { value: 'atPos', name: 'בהגעה למיקום מסוים', group: 'לפי מיקום' },
    { value: 'speed', name: 'בהגעה למהירות מסוימת', group: 'לפי מהירות' },
    { value: 'stop', name: 'בעצירה', group: 'לפי מהירות' },
  ]
  const endUnit = { time: 's', atTime: 's', dist: 'm', atPos: 'm', speed: 'm/s', stop: '' }[s.end.kind]

  return (
    <>
      <Head back={back} note={sectionName(at)} title={s.type === 'ask' ? 'שואלים' : s.type === 'change' ? 'משהו משתנה' : 'מה אם'} />
      {state && (
        <p className="now-state">
          בתחילת הסעיף: <Say text={`${q(state.t, 's')} מתחילת התנועה, מיקום x = ${q(state.x, 'm')}, מהירות ${q(state.v, 'm/s')}.`} />
        </p>
      )}

      {s.type === 'change' && (
        <section className="card task-form">
          <h2>מה משתנה?</h2>
          <Picker
            label="השינוי"
            value={s.change.kind}
            options={changes.map((k) => ({ value: k, name: changeName(start, k) }))}
            onChange={(kind) => {
              if (kind !== 'mu') return set({ change: makeChange(kind, toNumber(changeText) || 1) })
              setChangeText('0.1')
              set({ change: { kind, mu: 0.1, mus: 0.2 } })
            }}
          />
          {s.change.kind !== 'steady' && (
            <Num
              id="change"
              label={s.change.kind === 'mu' ? 'המקדם הקינטי החדש (לא בכמה ירד)' : 'הערך החדש'}
              unit={changeUnit[s.change.kind]}
              text={changeText}
              onText={(t) => {
                setChangeText(t)
                set({ change: s.change.kind === 'mu' ? { ...s.change, mu: toNumber(t) } : makeChange(s.change.kind, toNumber(t)) })
              }}
            />
          )}
          {s.change.kind === 'mu' && s.change.mus < s.change.mu && <p className="feedback wrong">המקדם הסטטי קטן מהקינטי. זה לא המצב הרגיל, כדאי לבדוק.</p>}
          {s.change.kind === 'mu' && (
            <Num
              id="change-mus"
              label="המקדם הסטטי החדש"
              text={musText}
              onText={(t) => {
                setMusText(t)
                if (s.change.kind === 'mu') set({ change: { ...s.change, mus: toNumber(t) } })
              }}
            />
          )}
        </section>
      )}

      {s.type !== 'whatif' && (
        <section className="card task-form">
          <h2>מתי הקטע מסתיים?</h2>
          <Picker label="הקטע מסתיים" value={s.end.kind} options={ends} onChange={(kind) => set({ end: kind === 'stop' ? { kind } : { kind, value: toNumber(endText) } })} />
          {s.end.kind !== 'stop' && (
            <Num
              id="end"
              label="המספר"
              unit={endUnit}
              text={endText}
              onText={(t) => {
                setEndText(t)
                set({ end: { kind: s.end.kind as 'time', value: toNumber(t) } })
              }}
            />
          )}
        </section>
      )}

      <section className="card task-form">
        <h2>מה שואלים?</h2>
        <p className="muted">{s.type === 'whatif' ? 'בוחרים אחת.' : 'אפשר לבחור כמה. כולן יהיו בסעיף הזה, והניקוד מתחלק ביניהן.'}</p>
        {groups.map(([title, asks]) => (
          <div key={title} className="ask-group" role="group" aria-label={title}>
            <h3>{title}</h3>
            <div className="chips">
              {asks.map((a) => (
                <button key={a.value} type="button" className="button small" aria-pressed={s.asks.includes(a.value)} onClick={() => pick(a.value)}>
                  {a.name}
                </button>
              ))}
            </div>
          </div>
        ))}
        {s.asks.includes('xList') && (
          <label>
            באילו שניות של הסעיף? (עם פסיק ביניהן)
            <input
              inputMode="decimal"
              dir="ltr"
              value={timesText}
              onChange={(e) => {
                setTimesText(e.target.value)
                set({ times: e.target.value.split(',').map(Number).filter((n) => n > 0) })
              }}
            />
          </label>
        )}
        {words && (
          <>
            <label>
              השאלה
              <textarea rows={2} value={s.words.text} onChange={(e) => set({ words: { ...s.words, text: e.target.value } })} />
            </label>
            <p className="muted">כתבו תשובות וסמנו בעיגול את הנכונה.</p>
            {s.words.options.map((o, i) => (
              <div key={i} className="option-row">
                <input type="radio" name="right" aria-label={`תשובה ${i + 1} היא הנכונה`} checked={s.words.right === i} onChange={() => set({ words: { ...s.words, right: i } })} />
                <input aria-label={`תשובה ${i + 1}`} value={o} placeholder={`תשובה ${i + 1}`} onChange={(e) => set({ words: { ...s.words, options: s.words.options.map((x, j) => (j === i ? e.target.value : x)) } })} />
              </div>
            ))}
            <button type="button" className="button small" onClick={() => set({ words: { ...s.words, options: [...s.words.options, ''] } })}>
              + עוד תשובה
            </button>
          </>
        )}
      </section>

      {s.asks.length > 0 && !words && (
        <section className="card task-form">
          <h2>איך התלמיד עונה?</h2>
          <Cards
            value={s.mode}
            options={[
              { value: 'type' as const, name: 'מקליד מספר', about: 'האתר בודק לבד.' },
              { value: 'choice' as const, name: 'בוחר מתוך תשובות', about: 'האתר מציע תשובות שגויות של טעויות נפוצות.' },
            ]}
            onPick={(mode) => set({ mode })}
          />
          {s.mode === 'choice' && (
            <>
              {solved.answers.map((a) => (
                <p key={a.key} className="muted">
                  <Say text={a.label} />: <b><Say text={`✓ ${f(a.value)}`} /></b>, <Say text={wrongOptions(a.value).map(f).join(', ')} />
                </p>
              ))}
              <Toggle label="להוסיף ״אחר״" on={s.other} set={(other) => set({ other })} off="התלמיד חייב לבחור אחת מהתשובות." onText="מי שקיבל תוצאה אחרת מקליד אותה, ואתם תראו למה היא כנראה יצאה." />
            </>
          )}
        </section>
      )}

      {s.type !== 'whatif' && at > 0 && (
        <section className="card task-form">
          <Toggle label="להתחיל ב״ידוע כי...״" on={s.recap} set={(recap) => set({ recap })} off="התלמיד ממשיך מהמספרים שהוא עצמו קיבל." onText="לפני הסעיף התלמיד יקבל את הזמן, המיקום והמהירות הנכונים." />
        </section>
      )}

      {s.type !== 'whatif' && (
        <section className="card task-form">
          <Toggle label="להוסיף הדגמה חיה" on={!!s.live} set={(live) => set({ live })} off="הסעיף בלי הדגמה." onText="מעל השאלה התלמיד רואה את המקרה זז, בלי מספרים שמגלים את התשובה." />
          {s.live && <Live start={start} section={s} solved={solved} />}
        </section>
      )}

      {/* כשמשהו לא ייתכן אין קופסה ירוקה, כדי שלא ייראה שהכול בסדר */}
      {solved.problem ? (
        <p ref={reason} className="feedback wrong" role="alert">
          <strong>הסעיף לא אפשרי כך, ואי אפשר לשמור אותו.</strong>
          <br />
          <Say text={solved.problem} />
        </p>
      ) : (
        <>
          <section className="computed" aria-live="polite">
            <strong>{words ? 'כך זה ייראה' : 'התשובות, כפי שהאתר חישב'}</strong>
            <p>
              <Say text={questionText(start, s, solved)} />
            </p>
            {solved.answers.map((a) => (
              <p key={a.key}>
                <Say text={a.label} />:{' '}
                <bdi dir="ltr">
                  <b>{f(a.value)}</b> <Unit u={a.unit} />
                </bdi>
              </p>
            ))}
          </section>
          {showWhy && why && (
            <p ref={reason} className="feedback wrong" role="alert">
              <Say text={why} />
            </p>
          )}
        </>
      )}
      <Main
        label={edit === undefined ? 'לשמור את הסעיף' : 'לשמור את השינוי'}
        onClick={() => {
          if (!why) return save(s)
          setShowWhy(true)
          // אחרי שההודעה כבר על המסך
          requestAnimationFrame(() => pointAt(reason.current))
        }}
        second={
          <button type="button" className="button quiet wide" onClick={back}>
            ביטול
          </button>
        }
      />
    </>
  )
}

/** תלמידים מומצאים, כדי להראות איך נראה דוח */
function Results({ quiz, back }: { quiz: Quiz; back: () => void }) {
  const solved = solve(quiz.start, quiz.sections, quiz.settings.g)
  const i = 1
  const target = solved[i]!.answers[0]!
  const [given, setGiven] = useState<Record<string, boolean>>({})
  const rows: { name: string; value: number; earlier: Record<string, number> }[] = [
    { name: 'תלמיד א׳', value: target.value, earlier: {} },
    { name: 'תלמיד ב׳', value: 8, earlier: { '0:v': 8 } },
    { name: 'תלמיד ג׳', value: 10.4, earlier: {} },
    { name: 'תלמיד ד׳', value: 31, earlier: {} },
  ]
  return (
    <>
      <Head back={back} note="תוצאות (תלמידים לדוגמה)" title="מה קרה במבחן" />
      <Help>כל תשובה שלא התאימה מוסברת. את הניקוד תמיד אפשר לשנות ביד.</Help>
      <section className="card">
          <h2>
            {sectionName(i)}: <Say text={target.label} />
          </h2>
          <p className="muted">
            התשובה הנכונה: <bdi dir="ltr">
              {f(target.value)} <Unit u={target.unit} />
            </bdi>
          </p>
          <ul className="report">
            {rows.map((r) => {
              const right = Math.abs(r.value - target.value) < 0.001
              const d = right ? null : diagnose(quiz, i, target.key, r.value, r.earlier)
              const auto = right || d?.points === 'full' || (d?.points === 'carried' && quiz.settings.carried === 'keep')
              const full = given[r.name] ?? auto
              return (
                <li key={r.name}>
                  <div>
                    <strong>{r.name}</strong> ענה <Say text={f(r.value)} />
                    <small>{right ? 'נכון' : (d?.note ?? 'לא זוהה למה')}</small>
                  </div>
                  <button type="button" className="button small" aria-pressed={full} onClick={() => setGiven({ ...given, [r.name]: !full })}>
                    {full ? '✓ קיבל ניקוד' : 'לתת ניקוד'}
                  </button>
                </li>
              )
            })}
          </ul>
      </section>
    </>
  )
}
