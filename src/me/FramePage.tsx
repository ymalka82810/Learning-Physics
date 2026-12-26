import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useState } from 'react'
import { pictureFrames, SPROUT_FRAME, TREE_FRAME } from '../../content/frames'
import { useSession } from '../account/session'
import { chosenFrame, frameOf, ownsFrame, TITLES } from '../game/awards'
import { gameState } from '../game/rules'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import { Avatar, PERSON } from './Avatar'

/** בחירת מסגרת לתמונה, מתוך מה שכבר הושג. הכיתה רואה אותה בדירוג */
export function FramePage() {
  const { user, profile } = useSession()
  const [error, setError] = useState<string | null>(null)
  const rank = frameOf(gameState(profile.progress).level)
  const chosen = chosenFrame(profile)
  const nameOf = (i: number) => TITLES[i] ?? 'אגדה'

  /** בלי מזהה: המסגרת של הדרגה, שמתחלפת כשעולים */
  function choose(id?: string) {
    setError(null)
    updateDoc(doc(db, 'users', user.uid), { 'skins.frame': id ?? deleteField() }).catch((e) => setError(errorText(e)))
  }

  const option = (o: { id?: string; name: string; how: string; frame?: number; art?: string; owned: boolean }) => (
    <li key={o.id ?? 'rank'}>
      <button type="button" aria-pressed={chosen === o.id} disabled={!o.owned} onClick={() => choose(o.id)}>
        <Avatar photo={profile.photo} name={profile.name} icon={PERSON} size="big" frame={o.frame} art={o.art} />
        <strong>{o.name}</strong>
        <small>{o.how}</small>
      </button>
    </li>
  )
  return (
    <>
      <p className="muted">המסגרת מופיעה סביב התמונה שלכם, גם בדירוג של הכיתה.</p>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="frame-pick">
        {option({ name: `הדרגה שלי: ${nameOf(rank)}`, how: 'מתחלפת לבד כשעולים בשם', frame: rank, owned: true })}
        {pictureFrames
          // הנבט והעץ הפורח הם אותה מסגרת, לפני ואחרי השדרוג
          .filter((f) => f.id !== (ownsFrame(profile, TREE_FRAME) ? SPROUT_FRAME : TREE_FRAME))
          .map((f) => option({ ...f, art: f.id, owned: ownsFrame(profile, f.id) }))}
      </ul>
      {rank > 1 && (
        <>
          <h2>מסגרות של דרגות קודמות</h2>
          <ul className="frame-pick">
            {Array.from({ length: rank - 1 }, (_, i) => option({ id: `rank-${i + 1}`, name: nameOf(i + 1), how: 'כבר עברתם אותה', frame: i + 1, owned: true }))}
          </ul>
        </>
      )}
    </>
  )
}
