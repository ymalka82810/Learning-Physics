import { useEffect, useState } from 'react'
import { loadClasses, type ClassInfo } from '../admin/data'
import { Leaderboard } from './Leaderboard'
import { errorText } from '../shared/errors'
import { useClassName } from '../account/classes'
import { JoinClassForm } from '../account/JoinClassPage'
import { useSession } from '../account/session'
import { ChatRows } from '../chat/ChatRows'
import { Loading } from '../nerdy/Loading'

/** הצ'אט ולוח המובילים של הכיתה. מנהל שלא שייך לכיתה רואה את הלוחות של הכיתות שהוא מנהל. */
export function ClassPage() {
  const { profile, role } = useSession()
  const className = useClassName(profile.classId)
  if (!profile.classId && role) return <ManagedClasses />
  if (!profile.classId)
    return (
      <>
        <h1>הכיתה</h1>
        <p>כדי לראות את הכיתה ולהופיע בה, מצטרפים עם קוד.</p>
        <JoinClassForm />
      </>
    )
  return (
    <>
      <h1>{className ?? 'הכיתה שלי'}</h1>
      <ChatRows classId={profile.classId} />
      <Leaderboard classId={profile.classId} />
      <p>
        <a href="#/me/stats">מה הכיתה רואה עליי?</a>
      </p>
      {!role && <p className="muted">מנהל הכיתה רואה גם את התשובות שלכם, מתי תרגלתם וכמה זמן.</p>}
    </>
  )
}

function ManagedClasses() {
  const { role } = useSession()
  const [classes, setClasses] = useState<ClassInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    loadClasses(role!).then(setClasses, (e) => setError(errorText(e)))
  }, [role])
  return (
    <>
      <h1>הכיתה</h1>
      {error && <p className="feedback wrong">{error}</p>}
      {!error && !classes && <Loading />}
      {classes?.length === 0 && (
        <p>
          עוד אין כיתות. <a href="#/admin/classes">פתיחת כיתה</a>
        </p>
      )}
      {classes?.map((c) => (
        <section key={c.id}>
          <h2>{c.name}</h2>
          <ChatRows classId={c.id} />
          <Leaderboard classId={c.id} />
        </section>
      ))}
    </>
  )
}
