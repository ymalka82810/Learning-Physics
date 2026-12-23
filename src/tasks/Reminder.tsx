import { useState } from 'react'
import { useTasks } from './data'
import { reminderOf, timeLeft, useNow } from './deadline'
import { isDone } from './tasks'
import './tasks.css'

/** המועד בתוך המפתח, כדי שאחרי הארכה התזכורות יופיעו שוב */
const seenKey = (taskId: string, due: number, reminder: number) => `task-reminder/${taskId}/${due}/${reminder}`

/** התראה בראש כל מסך למי שעוד לא הגיש, כשהזמן מתקרב לסיום. אחרי שסוגרים אותה היא חוזרת רק בתזכורת הבאה. */
export function Reminder({ openTask }: { openTask?: string }) {
  const mine = useTasks()
  const now = useNow()
  const [, setClosed] = useState(0)
  const next = (mine?.tasks ?? [])
    .filter((t) => t.id !== openTask && !isDone(t, mine!.work[t.id]))
    .flatMap((task) => {
      const reminder = reminderOf(task, now)
      return reminder === null || localStorage.getItem(seenKey(task.id, task.due!.toMillis(), reminder)) ? [] : [{ task, reminder, due: task.due!.toMillis() }]
    })
    .sort((a, b) => a.due - b.due)[0]
  if (!next) return null
  const { task, reminder, due } = next
  const close = () => {
    localStorage.setItem(seenKey(task.id, due, reminder), '1')
    setClosed((n) => n + 1)
  }
  return (
    <div className="reminder" role="alert">
      <a href={`#/tasks/${task.id}`} onClick={close}>
        <strong>הזמן להגשה נגמר בעוד {timeLeft(due, now)}</strong>
        <small>{task.title}. לחצו כדי להמשיך</small>
      </a>
      <button type="button" aria-label="סגירת ההתראה" onClick={close}>
        ✕
      </button>
    </div>
  )
}
