import type { Inquiry } from '../shared/types'
import { InquiryForm } from './InquiryForm'
import { STATUS_NAMES, TYPE_NAMES } from './inquiries'
import { Loading } from '../nerdy/Loading'

export function MessagesPage({ inquiries }: { inquiries: Inquiry[] | null }) {
  return (
    <>
      {!inquiries && <Loading />}
      {inquiries?.length === 0 && <p>יש שאלה, רעיון או תקלה? כותבים למנהלים, והתשובה מגיעה לכאן.</p>}
      <InquiryList inquiries={inquiries ?? []} base="me/messages" />
      <details>
        <summary className="button primary">הודעה חדשה למנהלים</summary>
        <InquiryForm types={['physics', 'bug', 'idea', 'mistake']} />
      </details>
    </>
  )
}

export function InquiryList({ inquiries, base, names }: { inquiries: Inquiry[]; base: string; names?: boolean }) {
  return (
    <ul className="list">
      {inquiries.map((i) => (
        <li key={i.id}>
          <a className="row" href={`#/${base}/${i.id}`}>
            <span>
              <strong>{i.text.length > 70 ? `${i.text.slice(0, 70)}…` : i.text}</strong>
              <small>
                {names && `${i.name}, `}
                {TYPE_NAMES[i.type]}
              </small>
            </span>
            <span className="tag" data-status={i.status}>
              {!names && !i.ownerSeen ? 'תשובה חדשה' : STATUS_NAMES[i.status]}
            </span>
          </a>
        </li>
      ))}
    </ul>
  )
}
