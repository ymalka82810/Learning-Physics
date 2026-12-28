import { useState } from 'react'
import { NumberField } from '../play/NumberField'
import { Picker } from '../play/Picker'
import { MINUTES, minutesProblem } from './exams'

/** כמה זמן למבחן: מהרשימה, או שעות ודקות שהמורה מקליד. value הוא בדקות, ויכול להיות לא תקין עד שמתקנים */
export function DurationPicker({ label, value, onChange }: { label: string; value: number; onChange: (minutes: number) => void }) {
  const [other, setOther] = useState(!MINUTES.includes(value))
  const [hours, setHours] = useState(() => String(Math.floor((value || 0) / 60)))
  const [minutes, setMinutes] = useState(() => String((value || 0) % 60))
  function type(h: string, m: string) {
    setHours(h)
    setMinutes(m)
    onChange(Number(h) * 60 + Number(m))
  }
  const problem = minutesProblem(value)
  return (
    <>
      <Picker
        label={label}
        value={other ? 'other' : String(value)}
        options={[...MINUTES.map((m) => ({ value: String(m), name: `${m} דקות` })), { value: 'other', name: 'זמן אחר' }]}
        onChange={(picked) => {
          setOther(picked === 'other')
          if (picked !== 'other') return onChange(Number(picked))
          setHours(String(Math.floor(value / 60)))
          setMinutes(String(value % 60))
        }}
      />
      {other && (
        <div className="due">
          <label>
            שעות
            <NumberField done="סיום" id="exam-hours" value={hours} onChange={(h) => type(h, minutes)} />
          </label>
          <label>
            דקות
            <NumberField done="סיום" id="exam-minutes" value={minutes} onChange={(m) => type(hours, m)} />
          </label>
        </div>
      )}
      {problem && <p className="feedback wrong">{problem}</p>}
    </>
  )
}
