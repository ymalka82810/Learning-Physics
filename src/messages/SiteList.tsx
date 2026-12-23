import { loadPeople } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { useSession } from '../account/session'
import { MenuRow } from '../me/Rows'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { go } from '../shared/router'
import type { Inquiry } from '../shared/types'
import { people } from './timeline'

/** אצל צוות האתר: שיחה אחת לכל אדם שפנה, ואפשר לפתוח שיחה עם מי שעוד לא. */
export function SiteList({ inbox }: { inbox: Inquiry[] | null }) {
  const { role, profile } = useSession()
  const { data: all, error } = useLoaded(() => loadPeople(role!))
  if (!inbox) return <Loading />
  const talks = people(inbox, profile.chatSeen)
  const others = (all ?? []).filter((p) => !talks.some((t) => t.uid === p.uid))
  return (
    <>
      {talks.length === 0 && <p className="muted">עוד אין פניות.</p>}
      <ul className="list">
        {talks.map((t) => (
          <MenuRow
            key={t.uid}
            href={`#/messages/site/${t.uid}`}
            icon="person"
            name={t.name}
            badge={t.unread ? 1 : 0}
            value={t.waiting ? 'מחכה לתשובה' : t.about}
          />
        ))}
      </ul>
      {error && <p className="feedback wrong">{error}</p>}
      {others.length > 0 && (
        <Picker label="שיחה חדשה" value="" options={others.map((p) => ({ value: p.uid, name: p.name }))} onChange={(uid) => go(`messages/site/${uid}`)} />
      )}
    </>
  )
}
