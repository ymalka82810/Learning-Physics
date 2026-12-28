import { useState } from 'react'
import { Picker } from '../../play/Picker'
import { parseAnswer } from '../../questions/engine'
import { graphProblem } from '../graph'
import { draftOf, GraphForm, graphOf, newGraph } from '../GraphForm'
import { ImageField } from '../ImageField'
import { startProblem, startWarning, usesG } from './engine'
import { BODIES } from './say'
import { topicOf, TOPICS } from './topics'
import { givenGraph, graphKind } from './topics/graphs'
import type { Field, Gender, Name, Start } from './types'
import { Help, Main, Num, Say, StoryView } from './ui'

export const toNumber = (text: string) => parseAnswer(text) ?? NaN

/** גרף לדוגמה, שהמורה משנה */
const EXAMPLE = [{ t: 0, v: 0 }, { t: 5, v: 10 }, { t: 10, v: 10 }]
/** שאלה חדשה בנושא, עם מספרים שאפשר לשנות */
export function newStart(topicId: string): Start {
  const topic = topicOf(topicId) ?? TOPICS[0]!
  return { topic: topic.id, story: topic.story, names: topic.bodies.map((b) => b.start), values: Object.fromEntries(topic.fields.map((x) => [x.key, x.start])), ...(graphKind(topic.id) && { points: EXAMPLE }) }
}

/** פעלים מהסיפורים המוכנים: זכר, נקבה, רבים */
const VERBS = [
  ['נוסע', 'נוסעת', 'נוסעים'], ['נמצא', 'נמצאת', 'נמצאים'], ['מונח', 'מונחת', 'מונחים'], ['נזרק', 'נזרקת', 'נזרקים'], ['עומד', 'עומדת', 'עומדים'], ['עובר', 'עוברת', 'עוברים'], ['וקשור', 'וקשורה', 'וקשורים'],
]
const word = (text: string) => new RegExp(`(^|[^א-ת])([הולבמכש]{0,2})${text}(?=$|[^א-ת])`, 'g')
/** מחליף את הגוף בסיפור המוכן, עם הפועל שאחריו */
function retell(story: string, from: Name, to: Name) {
  const at = { m: 0, f: 1, p: 2 }
  return story.replace(word(from.text), `$1$2${to.text}`).replace(/[א-ת]+/g, (w) => {
    const verb = VERBS.find((forms) => forms[at[from.gender]] === w)
    return verb ? verb[at[to.gender]]! : w
  })
}

/** שדות של נתונים, או בחירה מרשימה */
export function Fields({ prefix, fields, texts, onText }: { prefix: string; fields: Field[]; texts: Record<string, string>; onText: (key: string, text: string) => void }) {
  return fields.map((x) =>
    x.pick ? (
      <Picker key={x.key} label={x.name} value={texts[x.key] ?? ''} options={x.pick.map((name, i) => ({ value: String(i), name }))} onChange={(value) => onText(x.key, value)} />
    ) : (
      <Num key={x.key} id={`${prefix}-${x.key}`} label={x.name} unit={x.unit} note={x.note} text={texts[x.key] ?? ''} onText={(text) => onText(x.key, text)} />
    ),
  )
}
export const textsOf = (fields: Field[], values: Record<string, number> = {}) => Object.fromEntries(fields.map((x) => [x.key, String(values[x.key] ?? x.start)]))
export const valuesOf = (fields: Field[], texts: Record<string, string>) => Object.fromEntries(fields.map((x) => [x.key, toNumber(texts[x.key] ?? '')]))

/** מקדם סטטי קטן מהקינטי אפשרי, אבל כמעט תמיד זו טעות הקלדה */
export function FrictionNote({ values }: { values: Record<string, number> }) {
  const odd = ([['mus', 'mu'], ['mus0', 'mu0']] as const).some(([s, k]) => values[s]! < values[k]!)
  return odd && <p className="feedback wrong">המקדם הסטטי קטן מהקינטי. זה לא המצב הרגיל, כדאי לבדוק.</p>
}

/** ההתחלה של שאלה בסעיפים: סיפור, גופים ונתונים. נשמרת גם בלי סעיפים */
export function StartForm({ initial, g, saveLabel, onSave }: { initial: Start; g: number; saveLabel: string; onSave: (start: Start) => void }) {
  const topic = topicOf(initial.topic)!
  const [story, setStory] = useState(initial.story)
  const [names, setNames] = useState(initial.names)
  const [custom, setCustom] = useState(() => initial.names.map((name) => !BODIES.some((b) => b.text === name.text)))
  const [texts, setTexts] = useState(() => textsOf(topic.fields, initial.values))
  const [image, setImage] = useState(initial.image)
  const [uploading, setUploading] = useState(false)
  const kind = graphKind(topic.id)
  const [drawing, setDrawing] = useState(() => {
    const given = givenGraph(initial)
    return given ? draftOf(given) : { ...newGraph(), kind: kind ?? 'v' }
  })
  const graph = kind ? graphOf(drawing) : null
  let shown: Partial<Start> = {}
  if (graph) {
    const { kind: _, points, ...view } = graph
    shown = { points, view }
  }
  const start: Start = { topic: topic.id, story: story.trim(), names, values: valuesOf(topic.fields, texts), ...(image && { image }), ...shown }
  const bad = (graph ? graphProblem(graph) : null) ?? (startWarning(start) ? null : startProblem(start))
  const odd = startWarning(start)
  /** שם מהרשימה שנשאר בסיפור אחרי שהחליפו את מי שזז */
  const stale = BODIES.find((b) => !names.some((name) => name.text.includes(b.text)) && initial.names.concat(topic.bodies.map((x) => x.start)).some((old) => old.text === b.text) && word(b.text).test(story))

  function rename(i: number, name: Name) {
    setNames(names.map((old, j) => (j === i ? name : old)))
    if (story === topic.story || names[i]!.text) setStory(retell(story, names[i]!, name))
  }
  return (
    <>
      <Help>מה התלמיד יודע לפני סעיף א׳. מילאנו דוגמה, ואפשר לשנות בה הכול.</Help>
      <section className="card task-form">
        {topic.bodies.map((body, i) => (
          <div key={body.label}>
            <Picker
              label={body.label}
              value={custom[i] ? 'other' : names[i]!.text}
              options={[...BODIES.map((b) => ({ value: b.text, name: b.text })), { value: 'other', name: 'שם אחר, אכתוב בעצמי' }]}
              onChange={(text) => {
                const known = BODIES.find((b) => b.text === text)
                setCustom(custom.map((old, j) => (j === i ? !known : old)))
                if (known) rename(i, known)
              }}
            />
            {custom[i] && (
              <>
                <label>
                  השם, בלי ה׳ בהתחלה
                  <input value={names[i]!.text} maxLength={24} placeholder="למשל: מונית" onChange={(e) => setNames(names.map((old, j) => (j === i ? { ...old, text: e.target.value } : old)))} />
                </label>
                <Picker<Gender>
                  label="איך כותבים עליו?"
                  value={names[i]!.gender}
                  options={[
                    { value: 'm', name: 'זכר: הוא מאיץ' },
                    { value: 'f', name: 'נקבה: היא מאיצה' },
                    { value: 'p', name: 'רבים: הם מאיצים' },
                  ]}
                  onChange={(gender) => setNames(names.map((old, j) => (j === i ? { ...old, gender } : old)))}
                />
              </>
            )}
          </div>
        ))}
        <label>
          הסיפור
          <textarea rows={3} maxLength={1000} value={story} placeholder={`למשל: ${topic.story}`} onChange={(e) => setStory(e.target.value)} />
        </label>
        <p className="muted">את המספרים כותבים למטה, והאתר מוסיף אותם לשאלה לבד.</p>
        {stale && <p className="feedback wrong">בסיפור עוד כתוב ״{stale.text}״, ובחרתם גוף אחר. כדאי לתקן את הסיפור.</p>}
      </section>
      <section className="card task-form">
        <h2>הנתונים</h2>
        {topic.fields.some((x) => x.key === 'mus') && <p className="muted">למשטח חלק כותבים 0 בשני המקדמים. בדרך כלל הסטטי גדול מהקינטי.</p>}
        <Fields prefix="start" fields={topic.fields} texts={texts} onText={(key, text) => setTexts({ ...texts, [key]: text })} />
        <FrictionNote values={start.values} />
        {usesG(start) && (
          <p className="muted">
            מחשבים עם <Say text={`g = ${g} m/s²`} />.
          </p>
        )}
        {kind && <GraphForm fixed draft={drawing} onChange={setDrawing} />}
      </section>
      <section className="card task-form">
        <h2>שרטוט או תמונה (לא חובה)</h2>
        <ImageField image={image} onChange={setImage} onBusy={setUploading} />
      </section>
      <h2>כך התלמיד יראה את זה</h2>
      <section className="as-student">
        <StoryView start={start} g={g} />
      </section>
      {odd && (
        <p className="feedback hint" role="status">
          <strong>שימו לב, זה לא הגיוני:</strong> <Say text={odd} />
          <br />
          אפשר להמשיך בכל זאת. האתר לא יוכל לחשב תשובות, ולכן תכתבו בעצמכם את השאלות והתשובות.
        </p>
      )}
      <Main label={uploading ? 'התמונה עולה…' : saveLabel} why={bad} onClick={() => !uploading && onSave(start)} />
    </>
  )
}
