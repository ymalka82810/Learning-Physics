import { useEffect, useState } from 'react'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import type { Inquiry, News } from '../shared/types'
import { InquiryForm } from './InquiryForm'
import { STATUS_NAMES, TYPE_NAMES } from './inquiries'
import { isUnread, markNewsSeen } from './news'
import { when } from './when'

/** פניות של תלמיד על האתר, והודעות לכיתה מלפני שהיה צ'אט. שיחה עם המורה היא בצ'אט. */
export function MessagesPage({ inquiries, news }: { inquiries: Inquiry[] | null; news: News[] }) {
  const { user, profile } = useSession()
  // מה שהיה חדש בכניסה לעמוד נשאר מסומן כל עוד הוא פתוח
  const [seenBefore] = useState(profile.newsSeen)
  const unread = news.some((n) => isUnread(n, profile.newsSeen))
  useEffect(() => {
    if (unread) markNewsSeen(user.uid).catch(console.error)
  }, [unread, user.uid])

  return (
    <>
      {news.length > 0 && <h2>לכל הכיתה</h2>}
      {news.map((n) => (
        <div key={n.id} className="card">
          <p className="row">
            <small>
              {n.name}, {when(n.at)}
            </small>
            {isUnread(n, seenBefore) && <span className="tag">חדשה</span>}
          </p>
          <p className="message">{n.text}</p>
        </div>
      ))}
      <h2>השיחות שלי עם המנהלים</h2>
      {!inquiries && <Loading />}
      <p>
        {inquiries?.length === 0 && 'מצאתם טעות או תקלה, או שיש לכם רעיון? כותבים כאן, והתשובה מגיעה לכאן. '}
        {profile.classId && (
          <>
            שאלה בפיזיקה? <a href={`#/class/private/${profile.classId}/${user.uid}`}>כותבים למורה בצ'אט</a>.
          </>
        )}
      </p>
      <InquiryList inquiries={inquiries ?? []} />
      <details>
        <summary className="button primary">הודעה חדשה למנהלים</summary>
        <InquiryForm types={['bug', 'idea', 'mistake']} />
      </details>
    </>
  )
}

function tag(i: Inquiry, admin?: boolean) {
  if (!admin && !i.ownerSeen) return i.from ? 'הודעה חדשה' : 'תשובה חדשה'
  // בשיחה שמנהל פתח אין פנייה שצריך לענות עליה, עד שהתלמיד כותב
  if (i.from && i.status === 'answered') return null
  return STATUS_NAMES[i.status]
}

export function InquiryList({ inquiries, admin }: { inquiries: Inquiry[]; admin?: boolean }) {
  return (
    <ul className="list">
      {inquiries.map((i) => (
        <li key={i.id}>
          <a className="row" href={`#/me/messages/${i.id}`}>
            <span>
              <strong>{i.text.length > 70 ? `${i.text.slice(0, 70)}…` : i.text}</strong>
              <small>
                {admin && `${i.name}, `}
                {!admin && i.from ? `מאת ${i.from.name}` : TYPE_NAMES[i.type]}
              </small>
            </span>
            {tag(i, admin) && (
              <span className="tag" data-status={i.status}>
                {tag(i, admin)}
              </span>
            )}
          </a>
        </li>
      ))}
    </ul>
  )
}
