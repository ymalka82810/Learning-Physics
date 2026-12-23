import { Loading } from '../nerdy/Loading'
import type { Inquiry } from '../shared/types'
import { InquiryForm } from './InquiryForm'
import { STATUS_NAMES, TYPE_NAMES } from './inquiries'

/** פניות של תלמיד על האתר. שיחה עם המורה היא בצ'אט. */
export function MessagesPage({ inquiries }: { inquiries: Inquiry[] | null }) {
  return (
    <>
      {!inquiries && <Loading />}
      <p>
        {inquiries?.length === 0 && 'מצאתם טעות או תקלה, או שיש לכם רעיון? כותבים כאן, והתשובה מגיעה לכאן. '}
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
          <a className="row" href={`#/messages/site/${i.id}`}>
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
