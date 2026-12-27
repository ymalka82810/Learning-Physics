import { Empty, Framed } from '../shared/Framed'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import type { Inquiry } from '../shared/types'
import { useReplies } from './inquiries'
import { TalkRow } from './TalkRow'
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
  if (talks.length === 0) return <Empty picture="apple">עוד אין פניות.</Empty>
  return (
    <Framed>
    <ul className="list cards">
      {talks.map((t) => {
        const last = timeline(
          inbox.filter((i) => i.uid === t.uid),
          replies,
        ).at(-1)!
        return (
          <TalkRow
            key={t.uid}
            href={`#/inbox/${t.uid}`}
            name={t.name}
            preview={`${last.fromAdmin ? 'את/ה: ' : ''}${last.text}`}
            time={listTime(last.at?.toDate())}
            unread={t.unread}
          />
        )
      })}
    </ul>
    </Framed>
  )
}
