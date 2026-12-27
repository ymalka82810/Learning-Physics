import { useSession } from '../account/session'
import type { Time } from '../shared/types'
import type { ChatPlace, Message } from './chat'
import { recipients, useClassmates, useReceipts } from './receipts'
import { Sheet } from './Sheet'

function when(time: Time | undefined) {
  if (!time) return 'עכשיו'
  const date = time.toDate()
  const clock = date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })
  return date.toDateString() === new Date().toDateString() ? clock : `${date.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}, ${clock}`
}

/** מי קיבל את ההודעה ומי קרא אותה, ומתי */
export function MessageInfo({ message: m, place, onClose }: { message: Message; place: ChatPlace; onClose: () => void }) {
  const { user } = useSession()
  const receipts = useReceipts(place, true)
  // הרשימה של מי שעוד לא קיבל קיימת רק בצ'אט הכיתתי, ולפי התלמידים שבו
  const students = useClassmates(place.classId, user.uid, !place.uid)
  const at = m.at?.toMillis() ?? Date.now()
  const all = receipts ? recipients(receipts, place, m, at) : []
  const read = all.filter((p) => p.read !== undefined).sort((a, b) => (a.read?.toMillis() ?? Infinity) - (b.read?.toMillis() ?? Infinity))
  const got = all.filter((p) => p.read === undefined)
  const waiting = place.uid ? [] : (students ?? []).filter((s) => s.uid !== m.uid && !all.some((p) => p.uid === s.uid))
  const group = (title: string, people: { uid: string; name: string; time?: string }[]) => (
    <section>
      <h3>
        {title} ({people.length})
      </h3>
      {people.length === 0 && <p className="muted">אף אחד עדיין</p>}
      <ul className="who">
        {people.map((p) => (
          <li key={p.uid}>
            <div>
              <span>{p.name}</span>
              {p.time && <small>{p.time}</small>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
  return (
    <Sheet title="פרטי ההודעה" onClose={onClose}>
      {!receipts ? (
        <p className="muted">רגע…</p>
      ) : (
        <>
          {group('נקראה', read.map((p) => ({ ...p, time: `נקראה ${when(p.read)} · נמסרה ${when(p.got)}` })))}
          {group('נמסרה ועוד לא נקראה', got.map((p) => ({ ...p, time: `נמסרה ${when(p.got)}` })))}
          {waiting.length > 0 && group('עוד לא נמסרה', waiting)}
        </>
      )}
    </Sheet>
  )
}
