import '../admin/admin.css'
import { Picker } from '../play/Picker'
import { useTeacher } from './current'

/** כמה צבעים יש לכיתות ב־admin.css */
export const COLORS = 6

/**
 * בראש כל מסך של המורה, גם בגלילה: באיזו כיתה נמצאים, בצבע שלה. מחליפים כיתה רק כשיש onPick, כלומר בניהול.
 * count: מה מחכה בכל כיתה, ומוצג ליד שמה ברשימה.
 */
export function ClassBar({ count, onPick }: { count?: Record<string, number>; onPick?: (id: string) => void }) {
  const { classes, info } = useTeacher()
  if (!classes || !info) return null
  return (
    <div className="class-bar" data-color={classes.indexOf(info) % COLORS}>
      <span>הכיתה:</span>
      {onPick && classes.length > 1 ? (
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
