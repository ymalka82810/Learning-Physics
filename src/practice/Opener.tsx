import { useMemo, useState } from 'react'
import { openers, type Opener } from '../../content/openers'
import { usePreview } from '../account/preview'
import { useSession } from '../account/session'
import { SceneView } from '../engine/SceneView'
import { Formula, TextWithUnits } from '../questions/Formula'
import { said } from '../shared/notation'

const NO_SKINS = {}

/** שאלת הפתיחה של תת נושא, ואם כבר ניחשו אותה במכשיר הזה. בינתיים רק למנהלי האתר */
export function useOpener(subtopicId: string) {
  const { user } = useSession()
  const preview = usePreview()
  const opener = preview ? openers[subtopicId] : undefined
  const key = `opener/${user.uid}/${subtopicId}`
  // נקבע בכניסה, כדי שההדגמה תישאר על המסך אחרי הניחוש
  const [guessed, setGuessed] = useState(() => localStorage.getItem(key) !== null)
  return {
    opener,
    waiting: opener !== undefined && !guessed,
    remember: (chosen: number) => localStorage.setItem(key, String(chosen)),
    done: () => setGuessed(true),
  }
}

/** מתחייבים לתשובה, רואים מה קורה, ומקבלים הסבר. טעות לא עולה כלום */
export function OpenerCard(props: { opener: Opener; onChoose: (chosen: number) => void; onward: () => void; onwardLabel: string }) {
  const { opener, onChoose, onward, onwardLabel } = props
  const [chosen, setChosen] = useState<number | null>(null)
  const scene = useMemo(opener.scene, [opener])
  const waiting = useMemo(() => ({ ...scene, still: true, duration: 0 }), [scene])
  const answered = chosen !== null
  return (
    <section className="card">
      <h2>לפני הכול, נחשו</h2>
      <p className="ask">
        <TextWithUnits text={opener.ask} />
      </p>
      {/* key: אחרי הניחוש הציור מתחיל מחדש וזז */}
      <SceneView key={answered ? 'after' : 'before'} scene={answered ? scene : waiting} revealed skins={NO_SKINS} />
      <div className="guess">
        {opener.options.map((option, i) => (
          <button
            key={option}
            className="button"
            disabled={answered}
            data-answer={!answered ? undefined : i === opener.right ? 'right' : i === chosen ? 'wrong' : undefined}
            onClick={() => {
              setChosen(i)
              onChoose(i)
            }}
          >
            {option}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {answered && (
          <>
            <p className={chosen === opener.right ? 'feedback right' : 'feedback hint'}>
              {chosen === opener.right ? 'בול! ' : 'זה מפתיע את רוב האנשים. '}
              {said(opener.why)}
            </p>
            <p>{said(opener.really)}</p>
            <p className="formula-big">
              <Formula math={opener.formula.math} />
            </p>
            <p>{said(opener.formula.text)}</p>
          </>
        )}
      </div>
      <div className="actions">
        {answered ? (
          <button
            className="button primary"
            onClick={() => {
              onward()
              window.scrollTo(0, 0)
            }}
          >
            {onwardLabel}
          </button>
        ) : (
          <p className="muted">טעות בניחוש לא עולה כלום.</p>
        )}
      </div>
    </section>
  )
}
