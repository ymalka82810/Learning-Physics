import type { ReactNode } from 'react'
import { useSession } from '../account/session'
import { WallPage } from '../chat/WallPage'
import { WallRow } from '../chat/WallRow'
import { InfoText } from '../info/InfoPage'
import { INFO, isInfo } from '../info/pages'
import { MenuRow } from '../me/Rows'
import { AccountPage, ThemeRow, ViewSwitch } from '../me/SettingsPage'
import { PushPage, PushRow } from '../push/PushPage'
import { PageHead } from '../shared/PageHead'
import { SiteAdmins } from './SiteAdmins'

/** ההגדרות של מנהל האתר: בלי כיתה, פיזיקה וסימונים, כי הם של המורה והתלמיד */
export function SiteSettings({ page }: { page?: string }) {
  const { head } = useSession()
  if (page === 'account' || page === 'notifications' || page === 'wall' || isInfo(page)) {
    const [title, content]: [string, ReactNode] = isInfo(page) ? [INFO[page], <InfoText page={page} />] : page === 'notifications' ? ['התראות', <PushPage />] : page === 'wall' ? ['רקע לצ׳אט', <WallPage />] : ['החשבון', <AccountPage />]
    return (
      <>
        <PageHead to="me/settings" title={title} came />
        {content}
      </>
    )
  }
  return (
    <>
      <h1>הגדרות</h1>
      <ViewSwitch />
      {head && <SiteAdmins />}
      <h2 className="menu-group">תצוגה והתראות</h2>
      <ul className="list">
        <ThemeRow />
        <WallRow />
        <PushRow />
      </ul>
      <h2 className="menu-group">חשבון</h2>
      <ul className="list">
        <MenuRow href="#/me/account" icon="account" name="יציאה ומחיקת חשבון" />
      </ul>
      <h2 className="menu-group">על האתר</h2>
      <ul className="list">
        <MenuRow href="#/me/about" icon="about" name={INFO.about} />
        <MenuRow href="#/me/privacy" icon="privacy" name={INFO.privacy} />
        <MenuRow href="#/me/terms" icon="terms" name={INFO.terms} />
      </ul>
    </>
  )
}
