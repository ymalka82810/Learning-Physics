import { Confirm } from '../shared/Confirm'
import { leaveClass, useClassName } from './classes'
import { useSession } from './session'

export function LeaveClass() {
  const { user, profile } = useSession()
  const name = useClassName(profile.classId)
  const { classId } = profile
  if (!classId) return null
  return (
    <Confirm
      label="יציאה מהכיתה"
      className="button delete"
      title={`לצאת מהכיתה${name ? ` ${name}` : ''}?`}
      action="כן, לצאת"
      onConfirm={() => leaveClass(user.uid, classId)}
    >
      <p>לא תראו יותר את הכיתה ואת ההודעות שלה, והיא לא תראה אתכם. הנקודות, התפוחים והסקינים נשארים אצלכם.</p>
      <p>מה שכתבתם בצ'אט נשאר בו. אם תרצו למחוק הודעות, עשו זאת לפני היציאה. התשובות והציונים שלכם במטלות ובמבחנים נמחקים.</p>
      <p>כדי לחזור צריך שוב את קישור ההזמנה, ואישור של מנהל הכיתה.</p>
    </Confirm>
  )
}

/** מי שפתח קישור הזמנה כשהוא כבר בכיתה. אחרי היציאה הבקשה לכיתה החדשה נשלחת לבד. */
export function OtherClassPage() {
  const { profile } = useSession()
  const name = useClassName(profile.classId)
  return (
    <>
      <h1>אתם כבר בכיתה{name && ` ${name}`}</h1>
      <p>אפשר להיות בכיתה אחת בכל פעם. כדי להצטרף לכיתה שבקישור, יוצאים קודם מהכיתה הנוכחית.</p>
      <div className="actions">
        <a className="button primary" href="#/">
          להישאר בכיתה
        </a>
        <LeaveClass />
      </div>
    </>
  )
}
