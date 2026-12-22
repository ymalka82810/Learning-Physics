import { useEffect, useRef, useState } from 'react'
import { splashGone } from '../nerdy/splash'
import { Chase } from './Chase'
import { canFocus, enterFocus, isFocused, useFocused } from './focus'

/** מי שסירב לא נשאל שוב עד הפתיחה הבאה של האתר */
let declined = false

/** הרצועה שבגובה המצלמה, וההצעה להיכנס למיקוד בכל כניסה לאתר. */
export function Focus() {
  const focused = useFocused()
  const [offering, setOffering] = useState(false)
  useEffect(() => {
    if (!canFocus) return
    let here = true
    void splashGone.then(() => {
      if (here && !declined && !isFocused()) setOffering(true)
    })
    return () => {
      here = false
    }
  }, [])
  return (
    <>
      {focused && (
        <div className="focus-strip">
          <Chase />
        </div>
      )}
      {offering && <Offer onClose={() => setOffering(false)} />}
    </>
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
