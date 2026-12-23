import { useState } from 'react'
import { useSession } from '../account/session'
import { errorText } from '../shared/errors'
import { closePoll, unvote, useVotes, vote, type Message } from './chat'
import { useNear } from './files'

/** סקר של המורה. לחיצה מצביעה, לחיצה על תשובה אחרת מחליפה, ולחיצה חוזרת מבטלת. */
export function Poll({ message, path, teacher }: { message: Message & { kind: 'poll' }; path: string; teacher: boolean }) {
  const session = useSession()
  const [box, near] = useNear<HTMLDivElement>()
  const votes = useVotes(path, near)
  const [names, setNames] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const mine = votes?.find((v) => v.uid === session.user.uid)?.choice
  const total = votes?.length ?? 0
  const run = (action: Promise<unknown>) => {
    setError(null)
    action.catch((e) => setError(errorText(e)))
  }
  return (
    <div className="poll" ref={box}>
      <strong dir="auto">{message.text}</strong>
      <small>{message.closed ? 'הסקר נסגר' : 'בוחרים תשובה אחת. כולם רואים מי הצביע.'}</small>
      {message.options.map((option, i) => {
        const chosen = votes?.filter((v) => v.choice === i) ?? []
        return (
          <div key={i}>
            <button type="button" aria-pressed={mine === i} disabled={message.closed || !votes} onClick={() => run(mine === i ? unvote(session, path) : vote(session, path, i))}>
              <i aria-hidden="true" />
              <span dir="auto">{option}</span>
              <b>{chosen.length}</b>
              <span className="poll-bar" aria-hidden="true">
                <i style={{ width: `${total ? (chosen.length / total) * 100 : 0}%` }} />
              </span>
            </button>
            {names && chosen.length > 0 && <small>{chosen.map((v) => v.name).join(', ')}</small>}
          </div>
        )
      })}
      {error && <p className="feedback wrong">{error}</p>}
      <div className="poll-foot">
        {total > 0 && (
          <button type="button" className="button small quiet" aria-expanded={names} onClick={() => setNames(!names)}>
            {names ? 'להסתיר שמות' : `מי הצביע (${total})`}
          </button>
        )}
        {teacher && (
          <button type="button" className="button small quiet" onClick={() => run(closePoll(path, !message.closed))}>
            {message.closed ? 'לפתוח שוב' : 'לסגור את הסקר'}
          </button>
        )}
      </div>
    </div>
  )
}
