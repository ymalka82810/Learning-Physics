import { useState } from 'react'
import { G } from '../physics/dynamics'
import { NumberField } from '../play/NumberField'
import { Picker, type Option } from '../play/Picker'
import { parseAnswer, showAnswer } from '../questions/engine'
import { Formula, TextWithUnits } from '../questions/Formula'
import { newSeed } from '../questions/random'
import { written } from '../shared/notation'
import { calculate, type Sum } from './calc'
import { CalcField } from './CalcField'
import { wrongAnswers, wrongProblem } from './choices'
import { GRAVITY, lawOf, LAWS, quantityOf, solveLaw } from './laws'
import { ImageField } from './ImageField'
import type { OwnItem } from './tasks'

const SOURCES: Option<string>[] = [
  ...LAWS.map((l) => ({ value: l.id, name: l.name, group: l.group })),
  { value: 'sum', name: 'תרגיל שאני מקליד', group: 'אחר' },
  { value: 'words', name: 'בלי חישוב, תשובות במילים', group: 'אחר' },
]
export const HOW = [
  { value: 'type', name: 'כותבים את התשובה' },
  { value: 'american', name: 'אמריקאית, ארבע תשובות' },
] as const
export type How = (typeof HOW)[number]['value']

const plain = (n: number) => String(n)

/** המורה כותב שאלה: המילים, הכמויות, ואיך עונים. את התשובה האתר מחשב לבד. */
export function OwnForm({ initial, onSave, onCancel }: { initial?: OwnItem; onSave: (item: OwnItem) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial?.text ?? '')
  const [source, setSource] = useState(initial ? (initial.by === 'law' ? initial.law : initial.by) : LAWS[0]!.id)
  const law = lawOf(source)
  const [wanted, setWanted] = useState(initial?.by === 'law' ? initial.find : '')
  const find = law && (law.find[wanted] ? wanted : Object.keys(law.find)[0]!)
  const [values, setValues] = useState<Record<string, string>>(() => ({
    [GRAVITY]: plain(G),
    ...(initial?.by === 'law' && Object.fromEntries(Object.entries(initial.values).map(([sign, n]) => [sign, plain(n)]))),
  }))
  const [exercise, setExercise] = useState(initial?.by === 'sum' ? initial.sum : '')
  const [unit, setUnit] = useState(initial?.by === 'sum' ? initial.unit : '')
  const [options, setOptions] = useState<string[]>(initial?.by === 'words' ? initial.options : ['', '', '', ''])
  const [how, setHow] = useState<How>(initial && initial.by !== 'words' && initial.wrong ? 'american' : 'type')
  /** מה שהמורה כתב בעצמו. null כשהאתר ממלא */
  const [typed, setTyped] = useState<string[] | null>(initial && initial.by !== 'words' && initial.wrong ? initial.wrong.map(plain) : null)
  const [seed, setSeed] = useState(initial?.seed ?? newSeed)
  const [image, setImage] = useState(initial?.image)
  const [uploading, setUploading] = useState(false)

  const known = law ? law.quantities.filter((q) => q.sign !== find) : []
  const numbers = Object.fromEntries(known.map((q) => [q.sign, parseAnswer(values[q.sign] ?? '') ?? NaN]))
  const filled = known.every((q) => !Number.isNaN(numbers[q.sign]))
  const sum: Sum | null = law ? (filled ? solveLaw(law, find!, numbers) : null) : source === 'sum' ? calculate(exercise) : null
  const shownUnit = law ? quantityOf(law, find!).unit : unit.trim()
  const auto = sum ? wrongAnswers(sum.value, Object.values(numbers), seed).map(plain) : ['', '', '']
  const wrong = typed ?? auto
  const parsed = wrong.map(parseAnswer)
  const american = source !== 'words' && how === 'american'

  /** למה עוד אי אפשר להוסיף. null כשהכול מוכן */
  function missing(): string | null {
    if (source === 'words') {
      const all = options.map((o) => o.trim())
      if (!text.trim()) return 'צריך לכתוב את השאלה.'
      if (all.some((o) => !o)) return 'צריך למלא את ארבע התשובות.'
      return new Set(all).size < all.length ? 'שתי תשובות זהות.' : null
    }
    if (law && !filled) return 'ממלאים את הכמויות, והאתר מחשב את התשובה.'
    if (law && !sum) return 'עם המספרים האלה אין תוצאה אפשרית. כדאי לבדוק אותם.'
    if (!sum) return exercise.trim() ? 'התרגיל לא שלם, או שאין לו תוצאה.' : 'מקלידים תרגיל, והאתר מחשב את התשובה.'
    if (!text.trim() && !law && !sum.exercise) return 'צריך לכתוב שאלה, או להקליד תרגיל ולא רק מספר.'
    return american ? wrongProblem(sum.value, parsed) : null
  }
  const problem = missing()

  function add() {
    const base = { kind: 'own' as const, text: text.trim(), seed, ...(image && { image }) }
    const picked = american ? (parsed as number[]) : null
    if (source === 'words') onSave({ ...base, by: 'words', options: options.map((o) => o.trim()) })
    else if (law) onSave({ ...base, by: 'law', law: law.id, find: find!, values: numbers, wrong: picked })
    else onSave({ ...base, by: 'sum', sum: exercise, unit: unit.trim(), wrong: picked })
  }

  const replace = (list: string[], i: number, value: string) => list.map((old, j) => (j === i ? value : old))
  return (
    <section className="card task-form">
      <h2>{initial ? 'עריכת השאלה' : 'שאלה שלי'}</h2>
      <label>
        השאלה במילים{source !== 'words' && ' (לא חובה)'}
        <textarea rows={3} maxLength={1000} value={text} placeholder="למשל: מכונית נסעה בקו ישר. באיזו מהירות היא נסעה?" onChange={(e) => setText(e.target.value)} />
      </label>
      <ImageField image={image} onChange={setImage} onBusy={setUploading} />
      <Picker label="לפי מה האתר יחשב?" value={source} options={SOURCES} onChange={setSource} />
      {law && find && (
        <>
          <Picker
            label="מה התלמידים צריכים למצוא?"
            value={find}
            options={Object.keys(law.find).map((sign) => ({ value: sign, name: quantityOf(law, sign).name }))}
            onChange={setWanted}
          />
          <h3>הכמויות בשאלה</h3>
          {known.map((q) => (
            <div key={q.sign} className="quantity">
              <label htmlFor={`q-${q.sign}`}>
                {q.name} <bdi>({written(q.sign)})</bdi>
              </label>
              <span className="answer">
                <NumberField done="סיום" id={`q-${q.sign}`} value={values[q.sign] ?? ''} onChange={(value) => setValues({ ...values, [q.sign]: value })} />
                <span dir="ltr">
                  <TextWithUnits text={q.unit} />
                </span>
              </span>
            </div>
          ))}
        </>
      )}
      {source === 'sum' && (
        <>
          <label htmlFor="exercise">התרגיל</label>
          <span className="answer exercise">
            <CalcField id="exercise" value={exercise} onChange={setExercise} />
          </span>
          <label>
            יחידות (לא חובה)
            <input maxLength={20} value={unit} placeholder="למשל: מטר" onChange={(e) => setUnit(e.target.value)} />
          </label>
        </>
      )}
      {sum && (
        <div className="computed" aria-live="polite">
          <strong>האתר חישב:</strong>
          <p className="math" dir="ltr">
            <Formula math={`${law ? `${find} = ` : ''}${sum.exercise ? `${sum.math} = ` : ''}${showAnswer(sum.value)}${shownUnit && law ? ` ${shownUnit}` : ''}`} />
          </p>
          <small>גם תשובה מעוגלת מתקבלת, עד הפרש של 1%.</small>
        </div>
      )}
      {source === 'words' ? (
        <>
          <h3>ארבע התשובות</h3>
          {options.map((option, i) => (
            <label key={i}>
              {i === 0 ? 'התשובה הנכונה' : `תשובה שגויה ${i}`}
              <input maxLength={120} value={option} onChange={(e) => setOptions(replace(options, i, e.target.value))} />
            </label>
          ))}
          <p className="muted">התלמידים יראו אותן בסדר מעורבב.</p>
        </>
      ) : (
        <Picker label="איך עונים?" value={how} options={[...HOW]} onChange={setHow} />
      )}
      {american && sum && (
        <>
          <h3>התשובות השגויות</h3>
          <p className="muted">האתר הציע שלוש. אפשר לשנות כל אחת, והתשובה הנכונה נוספת לבד.</p>
          <div className="wrongs">
            {wrong.map((value, i) => (
              <span key={i} className="answer">
                <label htmlFor={`wrong-${i}`} className="sr">
                  תשובה שגויה {i + 1}
                </label>
                <NumberField done="סיום" id={`wrong-${i}`} value={value} onChange={(next) => setTyped(replace(wrong, i, next))} />
              </span>
            ))}
          </div>
          <button
            type="button"
            className="button small"
            onClick={() => {
              setTyped(null)
              setSeed(newSeed())
            }}
          >
            להציע אחרות
          </button>
        </>
      )}
      {problem && <p className="muted">{problem}</p>}
      <div className="actions">
        <button type="button" className="button primary" disabled={problem !== null || uploading} onClick={add}>
          {initial ? 'לשמור' : 'להוסיף'}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </section>
  )
}
