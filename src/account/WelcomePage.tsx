import { useEffect, useState } from 'react'
import { InfoLinks } from '../info/InfoPage'
import { errorText } from '../shared/errors'
import { LOCAL } from '../shared/firebase'
import { useRoute } from '../shared/router'
import { signIn } from './session'

/** פעם אחת לכל פתיחה של האתר */
let opened = false

export function WelcomePage() {
  const [area, invite] = useRoute()
  const [error, setError] = useState<string | null>(null)
  const [localName, setLocalName] = useState('תלמיד לדוגמה')

  const invited = area === 'join' && !!invite
  // מקישור הזמנה ניגשים ישר לכניסה עם גוגל. דפדפן שחוסם חלון בלי לחיצה משאיר את הכפתור
  useEffect(() => {
    if (!invited || opened || LOCAL) return
    opened = true
    signIn().catch((e: unknown) => console.warn('sign-in', e))
  }, [invited])

  async function enter() {
    setError(null)
    try {
      await signIn(localName)
    } catch (e) {
      setError(errorText(e))
    }
  }

  return (
    <div className="welcome">
      <svg viewBox="0 0 320 150" aria-hidden="true">
        <path className="ground" d="M0 128h320v22H0z" />
        <path className="cliff" d="M0 52h74v76H0z" />
        <path className="arc" d="M74 44c70 0 130 30 164 78" />
        <circle className="ball" cx="238" cy="119" r="9" />
      </svg>
      <h1>{invited ? 'הוזמנתם לכיתה' : 'לומדים פיזיקה'}</h1>
      <p>
        {invited
          ? 'נכנסים עם גוגל, והבקשה להצטרף נשלחת למורה של הכיתה.'
          : 'כפר מנותק בסערה, ורק חישוב נכון יביא אליו עזרה. סיפור אחד, עשרות שלבים, ותרגול לכל מקום שנתקעים בו.'}
      </p>
      {LOCAL && (
        <label>
          מצב מקומי: שם לכניסה
          <input value={localName} onChange={(e) => setLocalName(e.target.value)} />
        </label>
      )}
      <button className="button primary big" onClick={enter}>
        כניסה עם גוגל
      </button>
      <a className="button big" href={`#/try${invited ? `/${invite}` : ''}`}>
        לנסות את השלב הראשון
      </a>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <p className="muted">
        נשמרים השם, כתובת הדואר, התמונה, הכיתה, התשובות, זמני התרגול וההודעות שלך. חברי הכיתה רואים את השם, התמונה והנקודות, והמורה של הכיתה גם את
        התשובות. אפשר למחוק הכול בהגדרות. בכניסה מסכימים לתנאי השימוש.
      </p>
      <InfoLinks invite={invited ? invite : undefined} />
    </div>
  )
}
