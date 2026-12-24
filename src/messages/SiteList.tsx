import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import type { Inquiry } from '../shared/types'
import { useReplies } from './inquiries'
import './site.css'
import { listTime, people, timeline } from './timeline'

/**
 * אצל צוות האתר: רשימה כמו בוואטסאפ, שורה לכל מי שפנה, והאחרון למעלה.
 * אין כאן דרך לבחור אדם ולפתוח איתו שיחה: האתר רק עונה למי שכתב אליו.
 */
export function SiteList({ inbox }: { inbox: Inquiry[] | null }) {
  const { profile } = useSession()
  const replies = useReplies((inbox ?? []).map((i) => i.id))
  if (!inbox) return <Loading />
  const talks = people(inbox, replies, profile.chatSeen)
  if (talks.length === 0) return <p className="muted">עוד אין פניות.</p>
  return (
    <ul className="list">
      {talks.map((t) => {
        const last = timeline(
          inbox.filter((i) => i.uid === t.uid),
          replies,
        ).at(-1)!
        return (
          <li key={t.uid}>
            <a className="site-row" data-unread={t.unread || undefined} href={`#/messages/site/${t.uid}`}>
              <span className="site-face" aria-hidden="true">
                {t.name.trim()[0]}
              </span>
              <span className="site-text">
                <strong>{t.name}</strong>
                <small dir="auto">
                  {last.fromAdmin && 'את/ה: '}
                  {last.text}
                </small>
              </span>
              <span className="site-meta">
                <small>{listTime(last.at?.toDate())}</small>
                {t.unread && <b className="menu-new">חדשה</b>}
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
