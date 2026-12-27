import { useState } from 'react'
import { addSiteAdmin, adminKey, isEmail, removeSiteAdmin, useSiteAdmins } from '../account/siteAdmins'
import { Confirm } from '../shared/Confirm'

/** רק למנהל הראשי: מי עוד מנהל את האתר */
export function SiteAdmins() {
  const emails = useSiteAdmins()
  const [typed, setTyped] = useState('')
  const email = adminKey(typed)
  return (
    <>
      <h2 className="menu-group">מנהלי אתר נוספים</h2>
      <div className="card">
        {emails.map((e) => (
          <div key={e} className="actions">
            <span dir="ltr">{e}</span>
            <Confirm label="הסרה" title="להסיר את מנהל האתר?" action="הסרה" onConfirm={() => removeSiteAdmin(e)}>
              <p dir="ltr">{e}</p>
            </Confirm>
          </div>
        ))}
        <label>
          כתובת הדואר של חשבון גוגל
          <input type="email" dir="ltr" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </label>
        {isEmail(email) && !emails.includes(email) && (
          <Confirm label="הוספה" title="להוסיף מנהל אתר?" action="הוספה" onConfirm={() => addSiteAdmin(email).then(() => setTyped(''))}>
            <p dir="ltr">{email}</p>
            <p>אפשר יהיה לאשר ולדחות בקשות לפתוח כיתה, לקרוא את כל הפניות על האתר ולענות עליהן, ולהיכנס לכיתה לדוגמה כמורה וכתלמיד.</p>
          </Confirm>
        )}
      </div>
    </>
  )
}
