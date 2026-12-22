import type { Inquiry } from '../shared/types'
import { InquiryForm } from './InquiryForm'
import { STATUS_NAMES, TYPE_NAMES } from './inquiries'

export function MessagesPage({ inquiries }: { inquiries: Inquiry[] | null }) {
  return (
    <>
      <h1>הודעות</h1>
      <h2>הפניות שלי</h2>
      {!inquiries && <p className="muted">טוען…</p>}
      {inquiries?.length === 0 && <p className="muted">עוד לא שלחת פניות.</p>}
      <InquiryList inquiries={inquiries ?? []} base="messages" />
      <h2>פנייה חדשה למנהלים</h2>
      <InquiryForm types={['physics', 'bug', 'idea', 'mistake']} />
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
