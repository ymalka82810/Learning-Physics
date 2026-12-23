import { useEffect, useState, type FormEvent } from 'react'
import { errorText } from '../shared/errors'
import { go } from '../shared/router'
import { joinClass } from './classes'
import { useSession } from './session'

/** invite הוא הקוד שהגיע בקישור הזמנה. איתו ההצטרפות קורית לבד. */
export function JoinClassPage({ invite }: { invite?: string }) {
  const { profile } = useSession()
  return (
    <>
      <h1>שלום, {profile.name.split(' ')[0]}</h1>
      <p>כדי להתחיל, פתחו את קישור ההזמנה לכיתה, או כתבו כאן את הקוד שקיבלתם. עושים את זה פעם אחת.</p>
      <JoinClassForm key={invite} invite={invite} />
      <p>
        <a href="#/messages">הודעות</a>
      </p>
      <p>
        <a href={`#/try${invite ? `/${invite}` : ''}`}>לנסות את השלב הראשון לפני שמצטרפים</a>
      </p>
      <p>
        <a href="#/me/settings">להגדרות ולחשבון</a>
      </p>
    </>
  )
}

export function JoinClassForm({ invite = '' }: { invite?: string }) {
  const { user } = useSession()
  const [code, setCode] = useState(invite)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function join() {
    setBusy(true)
    setError(null)
    try {
      if (await joinClass(user.uid, code)) {
        if (invite) go('')
      } else setError('אין כיתה עם הקוד הזה. בדקו את הקוד ונסו שוב.')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  // פעם אחת, כשמגיעים מקישור הזמנה
  useEffect(() => {
    if (invite) void join()
  }, [])

  function submit(event: FormEvent) {
    event.preventDefault()
    void join()
  }

  return (
    <form className="card" onSubmit={submit}>
      <label>
        קוד כיתה
        <input
          dir="ltr"
          autoCapitalize="characters"
          autoComplete="off"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </label>
      <p className="muted">מנהל הכיתה יראה את ההתקדמות והתשובות שלכם, מתי תרגלתם וכמה זמן.</p>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <button className="button primary" disabled={busy || !code.trim()}>
        הצטרפות לכיתה
      </button>
    </form>
  )
}
