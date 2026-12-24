import { useEffect, useState } from 'react'
import { NumberField } from '../../src/play/NumberField'
import { Warning } from '../../src/shared/Confirm'
import { TextWithUnits } from '../../src/questions/Formula'
import { by, f, leadText, q, solve, wrongOptions, isNear, type Answer, type Quiz } from './model'
import { Live } from './demo'
import { howTo, why } from './feedback'
import { SKINS } from './skins'
import { Head, Help, LETTERS, sectionName, Say, StoryCard, toNumber, Unit } from './ui'

/** התשובות נשמרות לפי ״סעיף:גודל״ */
type Given = Record<string, string>
export interface Sitting {
  stage: 'intro' | 'run' | 'all' | 'done'
  at: number
  given: Given
  /** כמה סעיפים מההתחלה כבר ננעלו */
  locked: number
  ends: number
}
export const newSitting = (): Sitting => ({ stage: 'intro', at: 0, given: {}, locked: 0, ends: 0 })

/** סדר אחר לכל תלמיד כשהמורה הפעיל ערבוב */
const order = (values: number[], shuffle: boolean, seed: number) => (shuffle ? values.map((v, i) => [v, Math.sin(seed * 31 + i * 17)] as const).sort((a, b) => a[1] - b[1]).map(([v]) => v) : values.slice().sort((a, b) => a - b))

export function Student({ quiz, sitting, set, leave }: { quiz: Quiz; sitting: Sitting; set: (s: Sitting) => void; leave: () => void }) {
  const { start, sections, settings } = quiz
  const solved = solve(start, sections, settings.g)
  const { stage, at, given, locked } = sitting
  const [ask, setAsk] = useState<{ lock: number } | 'submit' | null>(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const title = settings.title || 'מבחן לדוגמה'
  const keysOf = (i: number) => (sections[i]!.asks.includes('words') ? ['words'] : solved[i]!.answers.map((a) => a.key))
  const filled = (i: number) => keysOf(i).filter((k) => (given[`${i}:${k}`] ?? '') !== '' && given[`${i}:${k}`] !== 'אחר').length
  const status = (i: number) => (filled(i) === 0 ? 'empty' : filled(i) < keysOf(i).length ? 'partial' : 'full')

  if (stage === 'intro')
    return (
      <>
        <Head back={leave} note="מבחן" title={title} />
        <section className="card">
          <p className="ask">
            {sections.length} סעיפים, {settings.minutes} דקות.
          </p>
          <ol className="howto">
            <li>כותבים תשובה.</li>
            <li>
              לוחצים <b>״לסעיף הבא״</b>. התשובה נשמרת לבד.
            </li>
            <li>
              בסוף לוחצים <b>״להגיש״</b>.
            </li>
          </ol>
          <p className="muted">
            השעון מתחיל כשלוחצים, וממשיך גם אם יוצאים מהאתר. נכון או לא נכון רואים רק אחרי ההגשה.
            {settings.change === 'lock' && sections.some((s) => s.recap) && ' יש במבחן סעיף שאחריו אי אפשר לתקן את הקודמים, ותקבלו אזהרה לפני כן.'}
          </p>
        </section>
        <div className="builder-foot">
          <button type="button" className="button primary big" onClick={() => set({ ...newSitting(), stage: 'run', ends: Date.now() + settings.minutes * 60000 })}>
            להתחיל את המבחן
          </button>
        </div>
      </>
    )

  const left = Math.max(0, Math.min(settings.minutes * 60, Math.ceil((sitting.ends - now) / 1000)))
  /** מעבר לסעיף. אם בדרך יש סעיף שנועל את הקודמים, קודם מזהירים */
  const goTo = (i: number) => {
    const barrier = settings.change === 'lock' ? sections.findIndex((x, j) => x.recap && j > locked && j <= i) : -1
    if (barrier >= 0) setAsk({ lock: barrier })
    else set({ ...sitting, stage: 'run', at: i })
  }
  const submit = () => set({ ...sitting, stage: 'done' })

  if (stage === 'done' || left === 0) {
    let right = 0
    let total = 0
    /** מה שהתלמיד עצמו כתב, לבדיקת טעות נגררת */
    const numbers = Object.fromEntries(Object.entries(given).flatMap(([k, v]) => (Number.isNaN(toNumber(v)) ? [] : [[k, toNumber(v)]])))
    const rows = sections.map((s, i) => {
      const words = s.asks.includes('words')
      const items = words
        ? [{ label: s.words.text, ok: given[`${i}:words`] === s.words.options[s.words.right], mine: given[`${i}:words`], right: s.words.options[s.words.right]!, note: null as string | null, steps: [] as string[] }]
        : solved[i]!.answers.map((a) => {
            const mine = given[`${i}:${a.key}`]
            const value = toNumber(mine ?? '')
            const exact = isNear(value, a.value, settings.tolerance)
            const reason = exact || Number.isNaN(value) ? null : why(quiz, i, a.key, value, numbers)
            return { label: a.ask, ok: exact || !!reason?.credit, mine, right: q(a.value, a.unit), note: reason?.text ?? null, steps: exact ? [] : howTo(start, s, solved[i]!, a, settings.g) }
          })
      right += items.filter((x) => x.ok).length / items.length
      total += 1
      return items
    })
    return (
      <>
        <Head back={leave} note={title} title="הגשתם" />
        <p className="ask">
          הציון שלכם: <span className="grade">{Math.round((100 * right) / total)}</span>
        </p>
        <p className="muted">במבחן אמיתי התשובות וההסברים נפתחים אחרי שהמבחן ננעל לכל הכיתה.</p>
        {rows.map((items, i) => (
          <section key={i} className="card">
            <h2>{sectionName(i)}</h2>
            {items.map((x, j) => (
              <div key={j} className="answered">
                <p>
                  {x.ok ? '✓' : '✗'} <Say text={x.label} />
                  <br />
                  <small>
                    עניתם: <Say text={x.mine || 'בלי תשובה'} />
                  </small>
                </p>
                {(!x.ok || x.note) && (
                  <div className="explain">
                    {x.note && (
                      <p>
                        <Say text={x.note} />
                      </p>
                    )}
                    <p>
                      <strong>התשובה:</strong> <Say text={x.right} />
                    </p>
                    {x.steps.length > 0 && (
                      <>
                        <p>
                          <strong>איך מגיעים אליה:</strong>
                        </p>
                        {x.steps.map((line) => (
                          <p key={line} className="step" dir="ltr">
                            <TextWithUnits text={line} />
                          </p>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}
        <div className="builder-foot">
          <button type="button" className="button big" onClick={() => set(newSitting())}>
            לנסות שוב (בהדגמה)
          </button>
        </div>
      </>
    )
  }

  const clock = (
    <div className="exam-top">
      <span role="timer">
        ⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </span>
      <div className="dots" role="group" aria-label="הסעיפים">
        {sections.map((_, i) => (
          <button key={i} type="button" data-status={status(i)} aria-current={stage === 'run' && i === at ? 'step' : undefined} aria-label={`${sectionName(i)}${status(i) === 'full' ? ', יש תשובה' : ''}${i < locked ? ', נעול' : ''}`} onClick={() => goTo(i)}>
            {LETTERS[i]}
            <small>{i < locked ? '🔒' : status(i) === 'full' ? '✓' : status(i) === 'partial' ? '½' : ''}</small>
          </button>
        ))}
      </div>
    </div>
  )

  const missing = sections.map((_, i) => i).filter((i) => status(i) !== 'full')
  const submitDialog = ask === 'submit' && (
    <Warning title="להגיש את המבחן?" action="כן, להגיש" cancel="לחזור למבחן" onClose={() => setAsk(null)} onConfirm={async () => submit()}>
      <p>{missing.length ? `חסרה תשובה ב${missing.map(sectionName).join(', ')}.` : 'עניתם על הכול.'} אחרי ההגשה אי אפשר לשנות.</p>
    </Warning>
  )

  const lockDialog = typeof ask === 'object' && ask && (
    <Warning title="רגע לפני שממשיכים" action="להמשיך" cancel="לחזור" onClose={() => setAsk(null)} onConfirm={async () => set({ ...sitting, stage: 'run', at: ask.lock, locked: ask.lock })}>
      <p>
        ב{sectionName(ask.lock)} יש נתונים מהסעיפים הקודמים. אחרי שתמשיכו לא תוכלו לשנות את הסעיפים שלפניו.
      </p>
      {missing.some((i) => i < ask.lock) && <p className="feedback wrong">עוד לא עניתם על הכול ב{missing.filter((i) => i < ask.lock).map(sectionName).join(', ')}.</p>}
    </Warning>
  )

  if (stage === 'all')
    return (
      <>
        {clock}
        <Help>כאן רואים מה כבר עניתם. לוחצים על סעיף כדי לחזור אליו.</Help>
        <ul className="list">
          {sections.map((_, i) => (
            <li key={i}>
              <button type="button" className="row plain" onClick={() => goTo(i)}>
                <span>
                  {sectionName(i)}
                  <small>
                    <Say
                      text={keysOf(i)
                        .map((k) => given[`${i}:${k}`] || '—')
                        .join(' · ')}
                    />
                  </small>
                </span>
                <span className="tag" data-status={status(i) === 'full' ? 'answered' : undefined}>
                  {i < locked ? 'נעול' : status(i) === 'full' ? 'יש תשובה' : status(i) === 'partial' ? 'חסר חלק' : 'ריק'}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="exam-foot">
          <button type="button" className="button" onClick={() => set({ ...sitting, stage: 'run' })}>
            לחזור לשאלה
          </button>
          <button type="button" className="button primary" onClick={() => setAsk('submit')}>
            להגיש את המבחן
          </button>
        </div>
        {submitDialog}
        {lockDialog}
      </>
    )

  const s = sections[at]!
  const sol = solved[at]!
  const isLocked = at < locked
  const write = (k: string, v: string) => set({ ...sitting, given: { ...given, [`${at}:${k}`]: v } })
  const next = at + 1
  const forward = () => (next < sections.length ? goTo(next) : set({ ...sitting, stage: 'all' }))

  const field = (a: Answer) => {
    const id = `${at}-${a.key}`
    const value = given[`${at}:${a.key}`] ?? ''
    const options = order([a.value, ...wrongOptions(a.value)], settings.shuffle, at + 1)
    const other = value === 'אחר' || (value !== '' && !options.some((o) => f(o) === value))
    return (
      <fieldset key={a.key} className="part" disabled={isLocked}>
        <legend>
          <Say text={a.ask} />
        </legend>
        {s.mode === 'choice' && (
          <div className="choices">
            {options.map((o) => (
              <button key={o} type="button" className="button" aria-pressed={value === f(o)} onClick={() => write(a.key, value === f(o) ? '' : f(o))}>
                <bdi dir="ltr">
                  {f(o)} <Unit u={a.unit} />
                </bdi>
              </button>
            ))}
            {s.other && (
              <button type="button" className="button" aria-pressed={other} onClick={() => write(a.key, 'אחר')}>
                אחר
              </button>
            )}
          </div>
        )}
        {(s.mode === 'type' || (s.other && other)) && (
          <div className="answer">
            <label className="sr" htmlFor={id}>
              {a.label}
            </label>
            <NumberField done="סיום" id={id} value={value === 'אחר' ? '' : value} onChange={(v) => write(a.key, v || (s.mode === 'choice' ? 'אחר' : ''))} />
            <Unit u={a.unit} />
          </div>
        )}
      </fieldset>
    )
  }

  const before = sol.before
  return (
    <>
      {clock}
      <details className="chapter-fold story-fold" open={at === 0 || undefined}>
        <summary className="row">
          <strong>הסיפור והנתונים</strong>
          <small>לחיצה פותחת וסוגרת</small>
        </summary>
        <div className="extras">
          <StoryCard start={start} g={settings.g} />
        </div>
      </details>
      {at > 0 && (
        <details className="chapter-fold">
          <summary className="row">
            <strong>מה עניתם עד עכשיו</strong>
          </summary>
          <ul className="extras mine">
            {sections.slice(0, at).map((_, i) => (
              <li key={i}>
                {sectionName(i)}: <Say text={keysOf(i).map((k) => given[`${i}:${k}`] || 'בלי תשובה').join(' · ')} />
              </li>
            ))}
          </ul>
        </details>
      )}
      <article key={at} className="question">
        <h2>
          {sectionName(at)} <small>מתוך {sections.length}</small>
        </h2>
        {s.recap && (
          <p className="notice">
            <Say text={`ידוע כי לאחר ${q(before.t, 's')} מתחילת התנועה ה${start.body} ${by(start, 'נמצא', 'נמצאת', 'נמצאים')} במיקום x = ${q(before.x, 'm')}, ו${by(start, 'מהירותו', 'מהירותה', 'מהירותם')} ${q(before.v, 'm/s')}.`} />
          </p>
        )}
        {s.live && s.type !== 'whatif' && <Live start={start} section={s} solved={sol} skins={SKINS} />}
        {s.type !== 'whatif' && (
          <p className="ask">
            <Say text={leadText(start, s, sol)} />
          </p>
        )}
        {s.asks.includes('words') && <p className="ask">
            <Say text={s.words.text} />
          </p>}
        {isLocked && <p className="feedback hint">הסעיף נעול. אפשר לקרוא אותו, אבל לא לשנות.</p>}
        {s.asks.includes('words') ? (
          <fieldset className="part" disabled={isLocked}>
            <div className="choices">
              {order(s.words.options.map((_, i) => i).filter((i) => s.words.options[i]!.trim()), settings.shuffle, at + 1).map((i) => (
                <button key={i} type="button" className="button" aria-pressed={given[`${at}:words`] === s.words.options[i]} onClick={() => write('words', s.words.options[i]!)}>
                  <Say text={s.words.options[i]!} />
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          sol.answers.map(field)
        )}
        {settings.hints && (
          <details className="chapter-fold">
            <summary className="row">נוסחאות</summary>
            <p className="extras math" dir="ltr">
              v = v₀ + a·t · x = x₀ + v₀·t + a·t²/2 · ΣF = m·a · f = μ·N
            </p>
          </details>
        )}
      </article>
      <div className="exam-foot">
        {at > 0 ? (
          <button type="button" className="button" onClick={() => set({ ...sitting, at: at - 1 })}>
            לסעיף הקודם
          </button>
        ) : (
          <button type="button" className="button quiet" onClick={() => set({ ...sitting, stage: 'all' })}>
            כל הסעיפים
          </button>
        )}
        <button type="button" className="button primary" onClick={forward}>
          {next < sections.length ? 'לסעיף הבא' : 'לסיום והגשה'}
        </button>
      </div>
      {lockDialog}
    </>
  )
}
