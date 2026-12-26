import { useEffect, useRef, useState } from 'react'
import { splashGone } from '../nerdy/splash'
import { Chase } from './Chase'
import { canFocus, enterFocus, isFocused, leaveFocus, useFocused } from './fullscreen'
import { countOffer, knowsFocus, shouldOfferFocus } from './offer'

/** מי שסירב לא נשאל שוב עד הפתיחה הבאה של האתר, גם כשנכנסים לחשבון או יוצאים ממנו */
let declined = false

/** הרצועה שבגובה המצלמה, וההצעה להיכנס למיקוד בפעמים הראשונות באתר. */
export function Focus() {
  const focused = useFocused()
  const [offering, setOffering] = useState(false)
  useEffect(() => {
    if (!canFocus) return
    let here = true
    void splashGone.then(() => {
      if (!here || declined || isFocused() || !shouldOfferFocus()) return
      countOffer()
      setOffering(true)
    })
    return () => {
      here = false
    }
  }, [])
  useEffect(() => {
    if (focused) knowsFocus()
  }, [focused])
  return (
    <>
      {focused && (
        <div className="focus-strip">
          <Chase />
        </div>
      )}
      {canFocus && <Toggle focused={focused} />}
      {offering && <Offer onClose={() => setOffering(false)} />}
    </>
  )
}

/** מסך מלא בלחיצה, ויציאה ממנו בלחיצה נוספת. בפינה השמאלית העליונה של כל מסך. */
function Toggle({ focused }: { focused: boolean }) {
  return (
    <button
      type="button"
      className="focus-toggle"
      aria-label={focused ? 'יציאה ממסך מלא' : 'מסך מלא'}
      title={focused ? 'יציאה ממסך מלא' : 'מסך מלא'}
      onClick={() => (focused ? leaveFocus() : enterFocus()).catch((e: unknown) => console.warn('focus', e))}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={focused ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'} />
      </svg>
    </button>
  )
}

function Offer({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => dialog.current?.showModal(), [])

  async function enter() {
    try {
      await enterFocus()
      dialog.current?.close()
    } catch {
      setFailed(true)
    }
  }

  return (
    <dialog
      ref={dialog}
      className="focus-offer"
      aria-labelledby="focus-title"
      onClose={() => {
        declined = !isFocused()
        onClose()
      }}
    >
      <Chase />
      <div>
        <h2 id="focus-title" style={{ marginTop: 0 }}>
          להיכנס למיקוד?
        </h2>
        <p>האתר ימלא את כל המסך, וניוטון ירדוף אחרי התפוח למעלה.</p>
        {failed && (
          <p className="feedback wrong" role="alert">
            הדפדפן לא אפשר מסך מלא. אפשר להמשיך כרגיל.
          </p>
        )}
        <button className="button primary big" onClick={enter}>
          כן, למסך מלא
        </button>
        <button className="button quiet" onClick={() => dialog.current?.close()}>
          לא עכשיו
        </button>
      </div>
    </dialog>
  )
}
