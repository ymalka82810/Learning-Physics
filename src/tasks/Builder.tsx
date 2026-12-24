import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { topics } from '../../content/topics'
import type { ClassInfo } from '../admin/data'
import { Picker } from '../play/Picker'
import { G, G_OPTIONS } from '../physics/dynamics'
import { newSeed } from '../questions/random'
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../questions/types'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import { dayOf, playable, showDay } from '../study/plan'
import { giveTask } from './data'
import { showDue } from './deadline'
import { clearDraft, dueOf, emptyDraft, extraOf, hasRecap, loadDraft, opensOf, saveDraft, timesProblem, type Draft } from './draft'
import { changeG, needsG, stampG } from './examG'
import { giveExam } from './examData'
import { MINUTES } from './exams'
import { graphProblem } from './graph'
import { draftOf, graphOf, OptionalGraph } from './GraphForm'
import { ImageField } from './ImageField'
import { ItemText } from './ItemText'
import { HOW, KINDS, OwnForm, type How } from './OwnForm'
import { copyGroup, countSections, describe, groupsOf, isPart, moveGroup, numberOf, relink, removeItem, sourcesBefore } from './parts'
import { StemView } from './PartContext'
import { drawItems, helpOff, labelOf, MAX_ITEMS, questionOf, type Item, type OwnItem, type Stem } from './tasks'
import { AfterRecap, AntiCopy, Redo, Scoring } from './Scoring'
import { ChainOverview, TopicList } from './chain/ChainScreens'
import { kindsFor, kindTitle, newStep, SectionForm, type StepKind } from './chain/SectionForm'
import { StartForm } from './chain/StartForm'
import { topicOf } from './chain/topics'
import type { ChainItem, Start, Step } from './chain/types'
import { Main, pointAt, Say, StoryView } from './chain/ui'
import { sectionName } from './chain/say'
import { chainProblem } from './slots'
import { Try } from './Try'
import { brokenVersion, versionName, Versions } from './Versions'
import { makeVersions } from './versions'
import './builder.css'
import { problemClass } from './problemClass'

/** הכניסה להכנה, מרשימת המטלות או המבחנים. אומרת כשיש משהו שהתחילו ולא שלחו */
export function StartBuilding({ info, exam = false }: { info: ClassInfo; exam?: boolean }) {
  const { items } = loadDraft(exam)
  const started = items.length > 0
  return (
    <>
      <p>
        <a className="button primary" href={`#/tasks/class/${info.id}/${exam ? 'exam-new' : 'new'}`}>
          {exam ? (started ? 'להמשיך את המבחן שהתחלתם' : 'מבחן חדש') : started ? 'להמשיך את המטלה שהתחלתם' : 'מטלה חדשה'}
        </a>
      </p>
      {started && <p className="muted">{describe(items)}. עוד לא נשלח לתלמידים.</p>}
    </>
  )
}

/**
 * הכנת מטלה או מבחן, באותם שלושה שלבים: שאלות, הגדרות, בדיקה ושליחה.
 * כל מסך הוא כתובת מתחת ל־new (או exam-new), ולכן גם ״אחורה״ בטלפון עובד:
 * add ו־add/short, add/story, add/site, ‏q/<מקום> לשאלה, ומתחתיה story, section ו־edit/<מקום>, ואחריהם settings ו־settings/send.
 */
export function Builder({ info, exam = false, path }: { info: ClassInfo; exam?: boolean; path: string[] }) {
  const word = exam ? 'מבחן' : 'מטלה'
  const list = `tasks/class/${info.id}${exam ? '/exams' : ''}`
  const base = `tasks/class/${info.id}/${exam ? 'exam-new' : 'new'}`
  const [draft, setDraft] = useState(() => loadDraft(exam))
  /** השאלות לפני המחיקה האחרונה */
  const [undo, setUndo] = useState<Item[] | null>(null)
  /** מה שנשלח עכשיו, למסך הסיום */
  const [gone, setGone] = useState<Draft | null>(null)
  const { stem: story, g } = draft
  const items = useMemo(() => (exam ? stampG(draft.items, g) : draft.items), [exam, draft.items, g])

  function change(next: Partial<Draft>) {
    const all = { ...draft, ...next }
    setDraft(all)
    setUndo(null)
    saveDraft(exam, all)
  }
  const setItems = (next: Item[]) => change({ items: relink(next) })
  function remove(next: Item[]) {
    change({ items: next })
    setUndo(items)
  }

  // אחרי שמירה חוזרים למסך שממנו באו, בלי להשאיר את הטופס ב״אחורה״ של הטלפון
  const here = path.join('/')
  const visited = useRef({ now: here, before: null as string | null })
  if (visited.current.now !== here) visited.current = { now: here, before: visited.current.now }
  function leave(to: string) {
    if (visited.current.before === to) window.history.back()
    else window.location.replace(`#/${base}${to && `/${to}`}`)
  }
  const at = (to: string) => `${base}/${to}`

  const [screen, second, third, fourth] = path
  const full = items.length >= MAX_ITEMS
  const head = Number(second)
  const group = screen === 'q' ? groupsOf(items).find((g) => g[0] === head) : undefined
  // כתובת של שאלה שכבר לא קיימת, או שלב שעוד אין לו מה להציג
  const sent = screen === 'settings' && second === 'send' ? gone : null
  const lost =
    !sent &&
    ((screen === 'q' && (!group || items[head]!.kind === 'site')) ||
      (screen === 'settings' && items.length === 0) ||
      (screen === 'add' && second === 'chain' && third !== undefined && !draft.chain) ||
      (screen === 'add' && second === 'story' && third === 'section' && !story))
  useEffect(() => {
    if (lost) window.location.replace(`#/${base}`)
  }, [lost, base])
  // הפתיח כבר נכנס לשאלה, והבאה מתחילה מפתיח ריק
  const placed = screen === 'q' && (story !== undefined || draft.chain !== undefined)
  useEffect(() => {
    if (placed) change({ stem: undefined, chain: undefined })
  }, [placed])
  if (lost) return null
  if (sent)
    return (
      <>
        <PageHead to={list} place={exam ? 'כל המבחנים' : 'כל המטלות'} title={exam ? 'המבחן נשלח' : 'המטלה נשלחה'} />
        <p className="feedback right" role="status">
          {info.name}: {describe(sent.items)}. {opensOf(sent) ? `יופיע אצל התלמידים ${showDue(opensOf(sent)!)}.` : 'כבר מופיע אצל התלמידים.'}
        </p>
        <p>התשובות והציונים יגיעו לרשימה, ושם גם אפשר לשנות את המועד.</p>
        <Footer>
          <button className="button primary big" onClick={() => window.location.replace(`#/${list}`)}>
            {exam ? 'לכל המבחנים' : 'לכל המטלות'}
          </button>
        </Footer>
      </>
    )

  const undoBar = undo && (
    <p className="undo" role="status">
      הוסר.
      <button className="button small" onClick={() => change({ items: undo })}>
        להחזיר
      </button>
    </p>
  )

  /** טופס של סעיף: קודם בוחרים סוג, ואז ממלאים */
  function section(options: { path: string; kind: string | undefined; title: string; note: string; back: string; place: string; before: Item[]; stem?: Stem; initial?: OwnItem; part?: boolean; onSave: (item: OwnItem) => void }) {
    const { kind, title, note, back, place, before, stem, initial, part, onSave } = options
    const known = KINDS.find((k) => k.value === kind)
    if (!known)
      return (
        <>
          <Head base={base} to={back} place={place} note={note} title={title} />
          {stem && <Folded stem={stem} />}
          <h2>מה התלמידים צריכים לעשות?</h2>
          <Choices>
            {KINDS.map((k) => (
              <Choice key={k.value} href={at(`${options.path}/${k.value}`)} name={k.name}>
                {k.about}
              </Choice>
            ))}
          </Choices>
        </>
      )
    const sources = part ? sourcesBefore([...before, { kind: 'own', part: true } as Item], before.length) : []
    return (
      <>
        <Head base={base} to={initial ? back : at(options.path)} place={initial ? place : 'סוג השאלה'} note={`${note}, ${title}`} title={known.name} />
        {stem && <Folded stem={stem} />}
        <OwnForm
          key={`${options.path}/${kind}`}
          kind={known.value}
          g={exam ? g : undefined}
          initial={initial}
          part={part}
          stemGraph={stem?.graph}
          sources={sources.map((s) => ({ id: s.id, value: s.value, name: `התשובה ל${sectionName(s.at)}` }))}
          saveLabel={initial ? 'לשמור' : part || stem ? 'לשמור את הסעיף' : `להוסיף ל${word}`}
          preview={(item) => (
            <section className="as-student">
              <h3>כך זה ייראה</h3>
              <ItemText items={[...before, item]} at={before.length} label="" bare />
            </section>
          )}
          onCancel={() => leave(back.slice(base.length + 1))}
          onSave={onSave}
        />
      </>
    )
  }

  /** ה־g של השאלות המחושבות: במבחן זה שהמורה קבע, ובמטלה זה של כל תלמיד. כאן רואים לפי שלכם */
  const itemG = exam ? g : G
  const newTitle = `${word} חד${exam ? 'ש' : 'שה'}`

  /** סעיף של שאלה מחושבת: קודם מה קורה בו, ואז הפרטים */
  function chainSection(options: { path: string; kind: string | undefined; start: Start; before: Step[]; note: string; back: string; place: string; initial?: ChainItem; onSave: (step: Step) => void }) {
    const { kind, start, before, note, back, place, initial, onSave } = options
    const topic = topicOf(start.topic)
    if (!topic) return null
    const kinds = kindsFor(topic, before.length)
    const known = initial?.step.type ?? kinds.find((k) => k.value === kind)?.value
    const story = (
      <details className="chapter-fold">
        <summary className="row">
          <strong>ההתחלה</strong>
          <small className="cut">{start.story || topic.name}</small>
        </summary>
        <div className="extras">
          <StoryView start={start} g={itemG} />
        </div>
      </details>
    )
    if (!known)
      return (
        <>
          <Head base={base} to={back} place={place} note={`${note}, ${sectionName(before.length)}`} title="מה קורה בסעיף?" />
          {story}
          <Choices>
            {kinds.map((k) => (
              <Choice key={k.value} href={at(`${options.path}/${k.value}`)} name={k.name}>
                {k.about}
              </Choice>
            ))}
          </Choices>
        </>
      )
    return (
      <>
        <Head base={base} to={initial ? back : at(options.path)} place={initial ? place : 'סוג הסעיף'} note={`${note}, ${sectionName(before.length)}`} title={kindTitle[known as StepKind]} />
        {story}
        <SectionForm
          key={`${options.path}/${known}`}
          start={start}
          before={before}
          initial={initial?.step ?? newStep(topic, known as StepKind)}
          seed={initial?.seed ?? 1}
          g={itemG}
          saveLabel={initial ? 'לשמור את השינוי' : 'לשמור את הסעיף'}
          onCancel={() => leave(back.slice(base.length + 1))}
          onSave={onSave}
        />
      </>
    )
  }

  if (screen === 'add' && second === 'chain' && third === undefined)
    return (
      <>
        <Head base={base} to={at('add')} place="הוספת שאלה" note={newTitle} title="על מה השאלה?" />
        <TopicList
          onPick={(chain) => {
            change({ chain })
            go(at('add/chain/start'))
          }}
        />
      </>
    )

  if (screen === 'add' && second === 'chain' && draft.chain) {
    if (third === 'section')
      return chainSection({
        path: 'add/chain/section',
        kind: fourth,
        start: draft.chain,
        before: [],
        note: newTitle,
        back: at('add/chain/start'),
        place: 'ההתחלה',
        onSave: (step) => {
          setItems([...items, { kind: 'chain', seed: newSeed(), start: draft.chain!, step }])
          leave(`q/${items.length}`)
        },
      })
    return (
      <>
        <Head base={base} to={at('add/chain')} place="הנושאים" note={`${newTitle}, ${topicOf(draft.chain.topic)?.name ?? ''}`} title="ההתחלה" />
        <StartForm
          key={draft.chain.topic}
          initial={draft.chain}
          g={itemG}
          saveLabel="להמשיך לסעיף א׳"
          onSave={(chain) => {
            change({ chain })
            go(at('add/chain/section'))
          }}
        />
      </>
    )
  }

  if (screen === 'add' && second === 'site')
    return (
      <>
        <Head base={base} to={at('add')} place="הוספת שאלה" note={newTitle} title="שאלות מוכנות מהאתר" />
        <SiteForm
          items={items}
          word={word}
          onSave={(more) => {
            setItems([...items, ...more].slice(0, MAX_ITEMS))
            leave('')
          }}
        />
      </>
    )

  if (screen === 'add' && second === 'story' && third === undefined)
    return (
      <>
        <Head base={base} to={at('add')} place="הוספת שאלה" note={`${newTitle}, שאלה בסעיפים`} title="הפתיח" />
        <StoryForm
          initial={story}
          saveLabel="המשך לסעיף א׳"
          onSave={(stem) => {
            change({ stem })
            go(at('add/story/section'))
          }}
        />
      </>
    )

  if (screen === 'add' && (second === 'short' || second === 'story')) {
    const long = second === 'story'
    return section({
      path: long ? 'add/story/section' : 'add/short',
      kind: long ? fourth : third,
      title: long ? sectionName(0) : 'שאלה קצרה',
      note: newTitle,
      back: at(long ? 'add/story' : 'add'),
      place: long ? 'הפתיח' : 'הוספת שאלה',
      before: [],
      stem: long ? story : undefined,
      onSave: (item) => {
        setItems([...items, long ? { ...item, stem: story! } : item])
        // שאלה בסעיפים נפתחת, כדי להוסיף לה את הסעיף הבא
        leave(long ? `q/${items.length}` : '')
      },
    })
  }

  if (screen === 'add')
    return (
      <>
        <Head base={base} to={base} place="השאלות" note={newTitle} title="איזו שאלה להוסיף?" />
        <AddChoices at={at} />
      </>
    )

  if (screen === 'q' && group && items[head]!.kind === 'chain') {
    const chain = group.map((i) => items[i] as ChainItem)
    const start = chain[0]!.start!
    const number = numberOf(items.slice(0, head + 1), head)
    const back = at(`q/${head}`)
    const note = `${newTitle}, שאלה ${number}`
    const place = `שאלה ${number}`
    const replace = (i: number, item: ChainItem) => {
      setItems(items.map((old, j) => (j === i ? item : old)))
      leave(`q/${head}`)
    }
    if (third === 'story')
      return (
        <>
          <Head base={base} to={back} place={place} note={note} title="ההתחלה" />
          <StartForm initial={start} g={itemG} saveLabel="לשמור את ההתחלה" onSave={(next) => replace(head, { ...chain[0]!, start: next })} />
        </>
      )
    if (third === 'section') {
      const end = group.at(-1)! + 1
      return chainSection({
        path: `q/${head}/section`,
        kind: fourth,
        start,
        before: chain.map((item) => item.step),
        note,
        back,
        place,
        onSave: (step) => {
          setItems([...items.slice(0, end), { kind: 'chain', part: true, seed: newSeed(), step }, ...items.slice(end)])
          leave(`q/${head}`)
        },
      })
    }
    const edited = third === 'edit' ? group.indexOf(Number(fourth)) : -1
    if (edited >= 0)
      return chainSection({
        path: `q/${head}/edit/${fourth}`,
        kind: undefined,
        start,
        before: chain.slice(0, edited).map((item) => item.step),
        note,
        back,
        place,
        initial: chain[edited]!,
        onSave: (step) => replace(group[edited]!, { ...chain[edited]!, step }),
      })
    const bad = group.some((i) => chainProblem(items, i))
    return (
      <>
        <Head base={base} to={base} place="כל השאלות" note={newTitle} title={place} />
        {undoBar}
        <p className="what-now">כאן רואים את כל השאלה, כולל התשובות. את התשובות רואים רק אתם.</p>
        <ChainOverview items={items} group={group} back={back} onRemove={(i) => remove(removeItem(items, i))} />
        {!full && (
          <a className="button add-wide" href={`#/${back}/section`}>
            + להוסיף {sectionName(group.length)}
          </a>
        )}
        <Main label="השאלה מוכנה" why={bad ? 'יש סעיף שלא אפשרי. הוא מסומן באדום.' : null} onClick={() => leave('')} />
      </>
    )
  }

  if (screen === 'q' && group) {
    const own = items[head] as OwnItem
    const number = numberOf(items.slice(0, head + 1), head)
    const back = at(`q/${head}`)
    const note = `${newTitle}, שאלה ${number}`
    if (third === 'story')
      return (
        <>
          <Head base={base} to={back} place={`שאלה ${number}`} note={note} title="הפתיח" />
          <StoryForm
            initial={own.stem}
            saveLabel="לשמור את הפתיח"
            onRemove={
              own.stem && (() => {
                const { stem: _, ...rest } = own
                setItems(items.map((old, i) => (i === head ? (rest as Item) : old)))
                leave(`q/${head}`)
              })
            }
            onSave={(stem) => {
              setItems(items.map((old, i) => (i === head ? { ...own, stem } : old)))
              leave(`q/${head}`)
            }}
          />
        </>
      )
    if (third === 'section') {
      const end = group.at(-1)! + 1
      return section({
        path: `q/${head}/section`,
        kind: fourth,
        title: sectionName(group.length),
        note,
        back,
        place: `שאלה ${number}`,
        before: group.map((i) => items[i]!),
        stem: own.stem,
        part: true,
        onSave: (item) => {
          setItems([...items.slice(0, end), item, ...items.slice(end)])
          leave(`q/${head}`)
        },
      })
    }
    const edited = third === 'edit' ? (items[Number(fourth)] as OwnItem | undefined) : undefined
    if (edited && group.includes(Number(fourth))) {
      const i = Number(fourth)
      return section({
        path: `q/${head}/edit/${i}`,
        kind: edited.by,
        title: group.length > 1 || own.stem ? sectionName(i - head) : 'עריכה',
        note,
        back,
        place: `שאלה ${number}`,
        before: group.filter((j) => j < i).map((j) => items[j]!),
        stem: own.stem,
        initial: edited,
        part: i > head,
        onSave: (item) => {
          setItems(items.map((old, j) => (j === i ? item : old)))
          leave(`q/${head}`)
        },
      })
    }
    return (
      <>
        <Head base={base} to={base} place="כל השאלות" note={newTitle} title={`שאלה ${number}`} />
        {undoBar}
        <section className="card">
          <h2>הפתיח</h2>
          {own.stem ? <StemView stem={own.stem} /> : <p className="muted">סיפור, שרטוט או גרף שכל הסעיפים מתייחסים אליהם. לא חובה.</p>}
          <a className="button small" href={`#/${back}/story`}>
            {own.stem ? 'לערוך את הפתיח' : '+ להוסיף פתיח'}
          </a>
        </section>
        {group.map((i, n) => (
          <section key={i} className="card">
            <h2>{sectionName(n)}</h2>
            <ItemText items={items} at={i} label="" bare />
            <div className="actions">
              <a className="button small" href={`#/${back}/edit/${i}`}>
                לערוך
              </a>
              {group.length > 1 && (
                <button className="button small delete" onClick={() => remove(removeItem(items, i))}>
                  להסיר
                </button>
              )}
            </div>
          </section>
        ))}
        {!full && (
          <a className="button add-wide" href={`#/${back}/section`}>
            + להוסיף {sectionName(group.length)}
          </a>
        )}
        <Footer>
          <button className="button primary big" onClick={() => leave('')}>
            השאלה מוכנה
          </button>
        </Footer>
      </>
    )
  }

  if (screen === 'settings' && second === 'send')
    return (
      <>
        <Head base={base} to={at('settings')} place="הגדרות" note={newTitle} title="בדיקה ושליחה" step={2} />
        <Send
          info={info}
          exam={exam}
          word={word}
          draft={draft}
          onChange={change}
          base={base}
          onSent={() => {
            clearDraft(exam)
            setGone(draft)
            setDraft(emptyDraft(exam))
            window.scrollTo(0, 0)
          }}
        />
      </>
    )

  if (screen === 'settings' && second === 'try')
    return (
      <>
        <Head base={base} to={at('settings/send')} place="בדיקה ושליחה" note="כך התלמיד רואה את זה. שום דבר לא נשמר" title={draft.title || newTitle} step={2} />
        <Try exam={exam} draft={draft} items={items} back={`#/${at('settings/send')}`} />
      </>
    )

  if (screen === 'settings') {
    const problem = timesProblem(draft, Date.now())
    return (
      <>
        <Head base={base} to={base} place="השאלות" note={newTitle} title="הגדרות" step={1} />
        <Settings exam={exam} word={word} draft={draft} onChange={change} />
        {problem && <p className="feedback wrong">{problem}</p>}
        <Footer>
          <button className="button primary big" disabled={problem !== null} onClick={() => go(at('settings/send'))}>
            המשך לבדיקה ושליחה
          </button>
        </Footer>
      </>
    )
  }

  return (
    <>
      <Head base={base} to={list} place={exam ? 'כל המבחנים' : 'כל המטלות'} title={newTitle} />
      {undoBar}
      {items.length === 0 ? (
        <>
          <p>מתחילים מהשאלות. את התשובות האתר מחשב ובודק לבד.</p>
          <AddChoices at={at} />
        </>
      ) : (
        <>
          <p className="muted">{describe(items)}. מה שהכנתם נשמר במכשיר הזה עד שתשלחו.</p>
          <QuestionList items={items} base={base} onMove={(i, by) => setItems(moveGroup(items, i, by))} onCopy={(i) => setItems(copyGroup(items, i))} onRemove={(group) => remove(group.reduceRight((rest, i) => removeItem(rest, i), items))}/>
          {full ? (
            <p className="muted">הגעתם ל־{MAX_ITEMS} סעיפים, וזה המקסימום.</p>
          ) : (
            <a className="button add-wide" href={`#/${at('add')}`}>
              + להוסיף שאלה
            </a>
          )}
          <Main label="המשך להגדרות" why={items.some((_, i) => chainProblem(items, i)) ? 'יש שאלה עם סעיף שלא אפשרי. היא מסומנת באדום.' : null} onClick={() => go(at('settings'))} />
          <Confirm
            label="להתחיל מחדש"
            className="button small delete"
            title="למחוק את כל מה שהכנתם?"
            action="כן, למחוק"
            onConfirm={async () => change(emptyDraft(exam))}
          >
            <p>השאלות וההגדרות של ה{word} הזה יימחקו.</p>
          </Confirm>
        </>
      )}
    </>
  )
}

const STEPS = ['שאלות', 'הגדרות', 'בדיקה ושליחה']

/** ראש המסך, ומתחתיו השלב שבו נמצאים. גם המסכים הפנימיים של שאלה הם השלב הראשון */
function Head({ step = 0, base, ...head }: { to: string; place: string; note?: string; title: string; base: string; step?: number }) {
  return (
    <>
      <PageHead {...head} />
      <Steps now={step} base={base} />
    </>
  )
}

/** איפה אנחנו בתהליך. אפשר לחזור לשלב קודם בלחיצה */
function Steps({ now, base }: { now: number; base: string }) {
  const hrefs = [base, `${base}/settings`, `${base}/settings/send`]
  return (
    <div className="steps-bar" role="group" aria-label="השלבים">
      <ol>
        {STEPS.map((name, i) => (
          <li key={name} data-state={i < now ? 'done' : i === now ? 'now' : 'next'}>
            {i < now ? (
              <a href={`#/${hrefs[i]}`}>
                <b>✓</b>
                {name}
              </a>
            ) : (
              <span aria-current={i === now ? 'step' : undefined}>
                <b>{i + 1}</b>
                {name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

const Footer = ({ children }: { children: ReactNode }) => <div className="builder-foot">{children}</div>
const Choices = ({ children }: { children: ReactNode }) => <div className="choices-list">{children}</div>

function Choice({ href, name, children }: { href: string; name: string; children: ReactNode }) {
  return (
    <a className="choice-card" href={`#/${href}`}>
      <strong>{name}</strong>
      <span>{children}</span>
    </a>
  )
}

function AddChoices({ at }: { at: (to: string) => string }) {
  return (
    <Choices>
      <Choice href={at('add/chain')} name="שאלה בסעיפים, שהאתר מחשב">
        בוחרים נושא וכותבים מה קורה. כל סעיף ממשיך מהמקום שבו הקודם נגמר, והאתר מחשב את כל התשובות.
      </Choice>
      <Choice href={at('add/short')} name="שאלה קצרה">
        שאלה אחת ותשובה אחת.
      </Choice>
      <Choice href={at('add/story')} name="שאלה על סיפור, תמונה או גרף">
        פתיח אחד, ומתחתיו סעיפים נפרדים שאתם כותבים.
      </Choice>
      <Choice href={at('add/site')} name="שאלות מוכנות מהאתר">
        בוחרים נושא, רמה וכמות.
      </Choice>
    </Choices>
  )
}

/** הפתיח, מקופל מעל הטופס של הסעיף */
function Folded({ stem }: { stem: Stem }) {
  return (
    <details className="chapter-fold">
      <summary className="row">
        <strong>הפתיח</strong>
        <small className="cut">{stem.text || 'שרטוט או גרף'}</small>
      </summary>
      <div className="extras">
        <StemView stem={stem} />
      </div>
    </details>
  )
}

function StoryForm({ initial, saveLabel, onSave, onRemove }: { initial?: Stem; saveLabel: string; onSave: (stem: Stem) => void; onRemove?: () => void }) {
  const [text, setText] = useState(initial?.text ?? '')
  const [image, setImage] = useState(initial?.image)
  const [drawing, setDrawing] = useState(initial?.graph ? draftOf(initial.graph) : null)
  const [uploading, setUploading] = useState(false)
  const graph = drawing ? graphOf(drawing) : undefined
  const problem = graph ? graphProblem(graph) : !text.trim() && !image ? 'כותבים מה קורה בשאלה, או מוסיפים תמונה או גרף.' : null
  return (
    <section className="card task-form">
      <label>
        מה קורה בשאלה?
        <textarea rows={4} maxLength={1000} value={text} placeholder="למשל: מכונית יוצאת ממנוחה ונוסעת בכביש ישר. לפניכם גרף המהירות שלה." onChange={(e) => setText(e.target.value)} />
      </label>
      <h3>שרטוט או תמונה (לא חובה)</h3>
      <ImageField image={image} onChange={setImage} onBusy={setUploading} />
      <h3>גרף (לא חובה)</h3>
      <OptionalGraph draft={drawing} onChange={setDrawing} />
      {problem && <p className={problemClass(problem)}>{problem}</p>}
      <div className="actions">
        <button className="button primary" disabled={problem !== null || uploading} onClick={() => onSave({ text: text.trim(), ...(image && { image }), ...(graph && { graph }) })}>
          {saveLabel}
        </button>
        {onRemove && (
          <button className="button delete" onClick={onRemove}>
            להסיר את הפתיח
          </button>
        )}
      </div>
    </section>
  )
}

function QuestionList(props: { items: Item[]; base: string; onMove: (group: number, by: -1 | 1) => void; onCopy: (group: number) => void; onRemove: (group: number[]) => void }) {
  const { items, base, onMove, onCopy, onRemove } = props
  const groups = groupsOf(items)
  return (
    <ol className="question-cards">
      {groups.map((group, n) => {
        const first = items[group[0]!]!
        const stem = first.kind === 'own' ? first.stem : undefined
        const chain = first.kind === 'chain' ? first : null
        const bad = group.some((i) => chainProblem(items, i))
        const sections = chain || stem || group.length > 1
        const question = questionOf(first)
        const kind = first.kind === 'site' ? 'מהאתר' : sections ? countSections(group.length) : 'שאלה קצרה'
        return (
          <li key={n} className="card" data-bad={bad || undefined}>
            <h2>
              שאלה {n + 1} <small>{kind}</small>
            </h2>
            <p className="cut-lines">{chain ? <Say own text={chain.start?.story || topicOf(chain.start?.topic ?? '')?.name || 'שאלה שהוסרה מהאתר'} /> : stem?.text || question?.text || 'שאלה שהוסרה מהאתר'}</p>
            {bad && <p className="feedback wrong">יש סעיף שלא אפשרי. פתחו את השאלה כדי לתקן.</p>}
            {!sections && question && <p className="muted">התשובה: {labelOf(question, question.answer)}</p>}
            {(stem?.graph || stem?.image) && <p className="muted">{[stem.graph && 'עם גרף', stem.image && 'עם תמונה'].filter(Boolean).join(', ')}</p>}
            <div className="actions">
              {first.kind !== 'site' && (
                <a className="button small" href={`#/${base}/q/${group[0]}`}>
                  {sections ? 'לפתוח ולערוך' : 'לערוך או להוסיף סעיף'}
                </a>
              )}
              {groups.length > 1 && (
                <>
                  <button className="button small" disabled={n === 0} aria-label={`להעלות את שאלה ${n + 1}`} onClick={() => onMove(n, -1)}>
                    ↑
                  </button>
                  <button className="button small" disabled={n === groups.length - 1} aria-label={`להוריד את שאלה ${n + 1}`} onClick={() => onMove(n, 1)}>
                    ↓
                  </button>
                </>
              )}
              {first.kind !== 'site' && items.length + group.length <= MAX_ITEMS && (
                <button className="button small" onClick={() => onCopy(n)}>
                  לשכפל
                </button>
              )}
              <button className="button small delete" onClick={() => onRemove(group)}>
                להסיר
              </button>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** אותן הגדרות למטלה ולמבחן. רק ״כמה זמן״ שייך למבחן בלבד */
function Settings({ exam, word, draft, onChange }: { exam: boolean; word: string; draft: Draft; onChange: (next: Partial<Draft>) => void }) {
  const today = dayOf()
  const time = (title: string, day: 'opensDay' | 'day', hour: 'opensTime' | 'time', none: string) => (
    <fieldset className="when">
      <legend>{title}</legend>
      <div className="due">
        <label>
          <span className="sr">{title}, </span>יום
          <input type="date" min={today} value={draft[day]} onChange={(e) => onChange({ [day]: e.target.value })} />
        </label>
        <label>
          <span className="sr">{title}, </span>שעה
          <input type="time" disabled={!draft[day]} value={draft[hour]} onChange={(e) => onChange({ [hour]: e.target.value })} />
        </label>
      </div>
      {draft[day] ? (
        <button className="button quiet small" onClick={() => onChange({ [day]: '' })}>
          לבטל את המועד
        </button>
      ) : (
        <p className="muted">{none}</p>
      )}
    </fieldset>
  )
  return (
    <>
      <section className="card task-form">
        <label>
          שם ה{word} (לא חובה)
          <input maxLength={80} value={draft.title} placeholder={`${word} ${showDay(today)}`} onChange={(e) => onChange({ title: e.target.value })} />
        </label>
      </section>
      <section className="card task-form">
        <h2>זמנים</h2>
        {exam && (
          <Picker
            label="כמה זמן יש לתלמיד, מרגע שהתחיל"
            value={String(draft.minutes)}
            options={MINUTES.map((m) => ({ value: String(m), name: `${m} דקות` }))}
            onChange={(m) => onChange({ minutes: Number(m) })}
          />
        )}
        {time('מתי זה נפתח?', 'opensDay', 'opensTime', 'בלי תאריך: נפתח מיד כששולחים.')}
        {time('עד מתי?', 'day', 'time', exam ? 'בלי תאריך: נשאר פתוח, וכל תלמיד רואה את התשובות מיד אחרי שהגיש.' : 'בלי תאריך: נשאר פתוח.')}
      </section>
      {exam && (
        <section className="card task-form">
          <h2>תאוצת הכובד</h2>
          <Picker
            dir="ltr"
            label="עם איזה g מחשבים במבחן"
            value={String(draft.g)}
            options={G_OPTIONS.map((g) => ({ value: String(g), name: `g = ${g}` }))}
            onChange={(next) => onChange({ g: Number(next), items: changeG(draft.items, draft.g, Number(next)) })}
          />
          <p className="muted">זה חל על כל הכיתה. תלמיד שרגיל ל־g אחר מקבל אזהרה לפני המבחן ובמהלכו.</p>
        </section>
      )}
      <Scoring draft={draft} onChange={onChange} />
      {exam ? (
        <>
          <AfterRecap draft={draft} onChange={onChange} />
          <AntiCopy draft={draft} onChange={onChange} />
        </>
      ) : (
        <Redo draft={draft} onChange={onChange} />
      )}
      <section className="card task-form">
        <h2>עזרה לתלמידים</h2>
        <div>
          <label className="check">
            <input type="checkbox" checked={!draft.noHints} onChange={(e) => onChange({ noHints: !e.target.checked })} />
            לאפשר רמזים
          </label>
        </div>
        <div>
          <label className="check">
            <input type="checkbox" checked={!draft.noFormulas} onChange={(e) => onChange({ noFormulas: !e.target.checked })} />
            לאפשר נוסחאות
          </label>
        </div>
        <p className="muted">רמזים יש רק בשאלות מהאתר. נוסחאות יש גם בשאלות בסעיפים שהאתר מחשב.</p>
      </section>
    </>
  )
}

function Send({ info, exam, word, draft, onChange, base, onSent }: { info: ClassInfo; exam: boolean; word: string; draft: Draft; onChange: (next: Partial<Draft>) => void; base: string; onSent: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const items = exam ? stampG(draft.items, draft.g) : draft.items
  const withGravity = exam && needsG(items, draft.g)
  const [opens, due] = [opensOf(draft), dueOf(draft)]
  const extra = useMemo(() => (exam ? extraOf(draft, items) : { of: '', list: [] }), [exam, draft])
  // הגרסאות שהמורה רואה הן אלה שנשלחות, גם אחרי שיוצאים וחוזרים
  useEffect(() => {
    if (exam && draft.extra !== extra) onChange({ extra })
  }, [exam, extra])
  const lock = exam && hasRecap(items) && !draft.allowFix
  const title = draft.title.trim() || `${word} ${showDay(dayOf())}`

  async function send() {
    // נבדק גם כאן, כי הזמן עובר כשהמסך פתוח
    const problem = timesProblem(draft, Date.now())
    if (problem) return setError(problem)
    const broken = brokenVersion([items, ...extra.list])
    if (broken >= 0) {
      pointAt(document.querySelector('.version[data-bad]'))
      return setError(broken ? `ב${versionName(broken)} יש סעיף שלא אפשרי. שנו שם מספר, או הגרילו גרסאות אחרות.` : 'יש סעיף שלא אפשרי. חזרו לשאלות ותקנו אותו.')
    }
    setBusy(true)
    setError(null)
    try {
      const data = { title, items, due, tolerance: draft.tolerance, ...(draft.carried && { carried: draft.carried }), ...(draft.noHints && { noHints: true as const }), ...(draft.noFormulas && { noFormulas: true as const }) }
      if (exam) await giveExam([info.id], { ...data, opens, minutes: draft.minutes, extra: extra.list, ...(draft.shuffle && { shuffle: true as const }), ...(lock && { lock: true as const }), ...(withGravity && { g: draft.g }) })
      else await giveTask([info.id], { ...data, ...(draft.askFirst && { askFirst: true as const }), ...(opens && { opens }) })
      onSent()
    } catch (e) {
      setError(`לא נשלח. ${errorText(e) ?? ''}`)
      setBusy(false)
    }
  }

  const facts: [string, string][] = [
    ['למי', info.name],
    ['מה', describe(items)],
    ...(exam ? [['כמה זמן', `${draft.minutes} דקות מרגע שהתלמיד מתחיל`] as [string, string]] : []),
    ...(withGravity ? [['תאוצת הכובד', `${draft.g} מטר לשנייה בריבוע`] as [string, string]] : []),
    ['נפתח', opens ? showDue(opens) : 'מיד'],
    ['עד', due ? showDue(due) : 'בלי הגבלה'],
    ['עזרה', helpOff(draft) || 'רמזים ונוסחאות פתוחים'],
    ['טעות נגררת', draft.carried ? 'מורידה ניקוד' : 'לא מורידה ניקוד'],
    ['סטייה מותרת', `${draft.tolerance}%`],
    ...(exam
      ? ([
          ['איך עונים', lock ? 'אפשר לשנות עד ההגשה, חוץ מסעיפים שננעלו לפני ״ידוע כי״' : 'אפשר לשנות תשובות עד ההגשה'],
          ['ערבוב תשובות', draft.shuffle ? 'כן, סדר אחר לכל תלמיד' : 'לא'],
          ['גרסאות', draft.versions > 1 ? `${draft.versions}, מחולקות באקראי` : 'אחת לכולם'],
          ['מתי רואים תשובות', due ? 'אחרי שהמבחן נסגר לכולם' : 'מיד אחרי ההגשה'],
        ] as [string, string][])
      : ([
          ['איך עונים', `בודקים כל סעיף ומתקנים בלי הגבלה${draft.askFirst ? ', באישור שלכם' : ''}`],
          ['מתי רואים פתרון', due ? 'אחרי המועד, או בציון מלא' : 'רק בציון מלא'],
        ] as [string, string][])),
  ]
  return (
    <>
      <section className="card">
        <h2>{title}</h2>
        <dl className="facts">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="actions">
          <a className="button small" href={`#/${base}`}>
            לשנות שאלות
          </a>
          <a className="button small" href={`#/${base}/settings`}>
            לשנות הגדרות
          </a>
        </div>
      </section>
      <a className="button wide" href={`#/${base}/settings/try`}>
        לעשות את {exam ? 'המבחן' : 'המטלה'} כמו תלמיד
      </a>
      <h2>{extra.list.length ? versionName(0) : 'השאלות והתשובות'}</h2>
      <p className="muted">כדאי לעבור עליהן פעם אחת. את התשובות רואים רק אתם.</p>
      <ol className="list">
        {items.map((_, i) => (
          <li key={i} className="topic" data-part={isPart(items, i) || undefined}>
            <ItemText items={items} at={i} />
          </li>
        ))}
      </ol>
      {extra.list.length > 0 && (
        <>
          <h2>שאר הגרסאות</h2>
          <Versions key={extra.of} items={items} list={extra.list} onChange={(list) => onChange({ extra: { ...extra, list } })} onRedraw={() => onChange({ extra: { ...extra, list: makeVersions(items, draft.versions - 1, newSeed()) } })} />
        </>
      )}
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <Footer>
        <button className="button primary big" disabled={busy} onClick={() => void send()}>
          {busy ? 'שולחים…' : `לשלוח ל${info.name}`}
        </button>
      </Footer>
    </>
  )
}

const COUNTS = ['1', '2', '3', '5', '10'].map((n) => ({ value: n, name: n }))

function SiteForm({ items, word, onSave }: { items: Item[]; word: string; onSave: (items: Item[]) => void }) {
  const [subtopicId, setSubtopicId] = useState(playable[0]!.id)
  const [level, setLevel] = useState<Difficulty | 'mixed'>('mixed')
  const [count, setCount] = useState('3')
  const [how, setHow] = useState<How>('type')
  /** עולה בכל ״להחליף״, כדי להגריל אחרות */
  const [draw, setDraw] = useState(0)
  const subtopic = playable.find((s) => s.id === subtopicId)!
  const levels = DIFFICULTIES.filter((d) => subtopic.templates.some((t) => t.difficulty === d))
  const chosen = level === 'mixed' || levels.includes(level) ? level : 'mixed'
  const pickedFor = `${subtopicId}/${chosen}/${count}/${how}/${draw}`
  const [picked, setPicked] = useState<{ key: string; list: Item[] }>({ key: '', list: [] })
  useEffect(() => {
    setPicked({ key: pickedFor, list: drawItems(subtopic, chosen, Number(count), items, how === 'american').slice(0, MAX_ITEMS - items.length) })
  }, [pickedFor])
  function swap(i: number) {
    const [other] = drawItems(subtopic, chosen, 1, [...items, ...picked.list], how === 'american')
    if (other) setPicked({ ...picked, list: picked.list.map((old, j) => (j === i ? other : old)) })
  }
  return (
    <>
      <section className="card task-form">
        <Picker
          label="נושא"
          value={subtopicId}
          options={topics.flatMap((t) => t.subtopics.filter((s) => s.templates.length > 0).map((s) => ({ value: s.id, name: s.title, group: t.title })))}
          onChange={setSubtopicId}
        />
        <Picker
          label="רמה"
          value={chosen}
          options={[{ value: 'mixed' as const, name: 'מעורב, מהקלה לקשה' }, ...levels.map((d) => ({ value: d, name: DIFFICULTY_NAMES[d] }))]}
          onChange={setLevel}
        />
        <Picker label="כמה שאלות" value={count} options={COUNTS} onChange={setCount} />
        <Picker label="איך עונים?" value={how} options={[...HOW]} onChange={setHow} />
      </section>
      <h2>אלה השאלות שייכנסו</h2>
      <ol className="list">
        {picked.list.map((_, i) => (
          <li key={`${picked.key}/${i}`} className="topic">
            <ItemText items={picked.list} at={i} />
            <button className="button small" onClick={() => swap(i)}>
              להחליף רק את זו
            </button>
          </li>
        ))}
      </ol>
      <button className="button small" onClick={() => setDraw(draw + 1)}>
        להחליף את כולן
      </button>
      <Footer>
        <button className="button primary big" disabled={picked.list.length === 0} onClick={() => onSave(picked.list)}>
          להוסיף ל{word}
        </button>
      </Footer>
    </>
  )
}
