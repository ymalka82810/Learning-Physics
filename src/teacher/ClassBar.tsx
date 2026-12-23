import '../admin/admin.css'
import type { ClassInfo } from '../admin/data'
import { Picker } from '../play/Picker'
import { BackButton } from '../shared/PageHead'

/** כמה צבעים יש לכיתות ב־admin.css */
export const COLORS = 6

/**
 * בראש כל מסך של המורה, גם בגלילה: באיזו כיתה נמצאים, בצבע שלה, ומעבר לכיתה אחרת.
 * count: מספר שמוצג ליד שם הכיתה ברשימה.
 */
export function ClassBar(props: { classes: ClassInfo[]; info: ClassInfo; back?: { to: string; place: string }; count?: Record<string, number>; onPick: (id: string) => void }) {
  const { classes, info, back, count, onPick } = props
  return (
    <div className="class-bar" data-color={classes.indexOf(info) % COLORS}>
      {back && <BackButton {...back} />}
      <span>הכיתה:</span>
      {classes.length > 1 ? (
        <Picker
          bare
          label="הכיתה שעובדים איתה עכשיו"
          value={info.id}
          options={classes.map((c) => ({ value: c.id, name: count?.[c.id] ? `${c.name} (${count[c.id]})` : c.name }))}
          onChange={(id) => id !== info.id && onPick(id)}
        />
      ) : (
        <strong>{info.name}</strong>
      )}
    </div>
  )
}
