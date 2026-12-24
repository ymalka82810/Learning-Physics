import type { ReactNode } from 'react'
import { InfoText } from '../info/InfoPage'
import { INFO, isInfo } from '../info/pages'
import { MenuRow } from '../me/Rows'
import { AccountPage, ThemeRow, ViewSwitch } from '../me/SettingsPage'
import { PageHead } from '../shared/PageHead'

/** ההגדרות של מנהל האתר: בלי כיתה, פיזיקה וסימונים, כי הם של המורה והתלמיד */
export function SiteSettings({ page }: { page?: string }) {
  if (page === 'account' || isInfo(page)) {
    const [title, content]: [string, ReactNode] = isInfo(page) ? [INFO[page], <InfoText page={page} />] : ['החשבון', <AccountPage />]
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
      <h2 className="menu-group">תצוגה</h2>
      <ul className="list">
        <ThemeRow />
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
