import { AboutText } from './AboutText'
import './info.css'
import { INFO, isInfo, type InfoId } from './pages'
import { PrivacyText } from './PrivacyText'
import { TermsText } from './TermsText'
import { PageHead } from '../shared/PageHead'

/** קישורים לדפים. invite הוא קוד מקישור הזמנה, שעובר מדף לדף כדי לא לאבד אותו לפני הכניסה. */
export function InfoLinks({ current, invite }: { current?: InfoId; invite?: string }) {
  return (
    <p className="info-links">
      {Object.entries(INFO).map(
        ([id, name]) =>
          id !== current && (
            <a key={id} className="button small" href={`#/${id}${invite ? `/${invite}` : ''}`}>
              {name}
            </a>
          ),
      )}
    </p>
  )
}

/** התוכן בלבד. הכותרת והחזרה באות מהמסך שמסביב. */
export function InfoText({ page, invite }: { page: InfoId; invite?: string }) {
  return (
    <div className="info">
      {page === 'about' ? <AboutText /> : page === 'privacy' ? <PrivacyText /> : <TermsText />}
      <InfoLinks current={page} invite={invite} />
    </div>
  )
}

/** הדף כשלא מחוברים. מי שמחובר רואה אותו בתוך ההגדרות. */
export function GuestInfoPage({ page, invite }: { page: InfoId; invite?: string }) {
  return (
    <div className="app">
      <main>
        <PageHead to={invite ? `join/${invite}` : ''} title={INFO[page]} />
        <InfoText page={page} invite={invite} />
      </main>
    </div>
  )
}

/** הדף שהכתובת מבקשת, אם היא של דף כזה. גם הכתובת מתוך ההגדרות, כי אפשר לשלוח אותה למי שלא מחובר. */
export function infoRoute(route: string[]): { page: InfoId; invite?: string } | null {
  const [page, invite] = route[0] === 'me' ? [route[1]] : route
  return isInfo(page) ? { page, invite } : null
}
