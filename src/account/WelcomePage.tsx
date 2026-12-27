import { useEffect, useState } from 'react'
import { InfoLinks } from '../info/InfoPage'
import { errorText } from '../shared/errors'
import { LOCAL } from '../shared/firebase'
import { useRoute } from '../shared/router'
import { signIn } from './session'
import { isInApp, isOldAddress, newAddress, openOutside } from './signInPlace'

export function WelcomePage() {
  const [area, invite] = useRoute()
  const [error, setError] = useState<string | null>(null)
  const [localName, setLocalName] = useState('תלמיד לדוגמה')

  const invited = area === 'join' && !!invite
  // נכנסים רק מהכתובת הנוכחית. קישור ההזמנה עובר איתנו
  const moved = !LOCAL && isOldAddress(window.location.hostname)
  useEffect(() => {
    if (moved) window.location.replace(newAddress(window.location.hash))
  }, [moved])
  // חלון שנפתח בלי לחיצה נתקע בחלק מהדפדפנים, ולכן הכניסה מתחילה רק מהכפתור
  const inApp = isInApp(navigator.userAgent, (navigator as { standalone?: boolean }).standalone === true)
  const [tried, setTried] = useState(false)
  const [copied, setCopied] = useState<boolean | null>(null)
  const address = window.location.href
  const outside = openOutside(navigator.userAgent, address)

  async function copy() {
    try {
      await navigator.clipboard.writeText(address)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  async function enter() {
    setError(null)
    try {
      await signIn(localName)
    } catch (e) {
      setError(errorText(e))
      setTried(true)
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
      {inApp ? (
        <div className="card">
          <h2>פותחים בדפדפן הרגיל</h2>
          <p>הקישור נפתח בתוך אפליקציה אחרת, ומשם גוגל לא מאפשרת להיכנס. פתחו אותו ב־Chrome או ב־Safari.</p>
          {outside && (
            <a className="button primary big" href={outside}>
              פתיחה בדפדפן
            </a>
          )}
          <button className="button big" onClick={copy}>
            {copied ? 'הקישור הועתק' : 'העתקת הקישור'}
          </button>
          {copied === false && (
            <p className="muted" dir="ltr">
              {address}
            </p>
          )}
        </div>
      ) : (
        <button className="button primary big" onClick={enter}>
          כניסה עם גוגל
        </button>
      )}
      <a className="button big" href={`#/try${invited ? `/${invite}` : ''}`}>
        לנסות את השלב הראשון
      </a>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      {tried && <p className="muted">לא הצלחתם להיכנס? סגרו את חלון הכניסה, ולחצו שוב. אם זה חוזר, פתחו את הקישור ישירות ב־Chrome או ב־Safari, לא בגלישה פרטית.</p>}
      <p className="muted">
        נשמרים השם, כתובת הדואר, התמונה, הכיתה, התשובות, זמני התרגול וההודעות שלך. חברי הכיתה רואים את השם, התמונה והנקודות, והמורה של הכיתה גם את
        התשובות. אפשר למחוק הכול בהגדרות. בכניסה מסכימים לתנאי השימוש.
      </p>
      <InfoLinks invite={invited ? invite : undefined} />
    </div>
  )
}
