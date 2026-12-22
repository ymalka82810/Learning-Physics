import { useState, type FormEvent } from 'react'
import { errorText } from '../shared/errors'
import { joinClass } from './classes'
import { useSession } from './session'

export function JoinClassPage() {
  const { profile } = useSession()
  return (
    <>
      <h1>שלום, {profile.name.split(' ')[0]}</h1>
      <p>כדי להתחיל, כתבו את קוד הכיתה שקיבלתם. עושים את זה פעם אחת.</p>
      <JoinClassForm />
      <p>
        <a href="#/account">לחשבון שלי</a>
      </p>
    </>
  )
}

export function JoinClassForm() {
  const { user } = useSession()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (!(await joinClass(user.uid, code))) setError('אין כיתה עם הקוד הזה. בדקו את הקוד ונסו שוב.')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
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
