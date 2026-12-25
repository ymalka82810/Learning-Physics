import { Timestamp } from 'firebase/firestore'
import { useState } from 'react'
import { Assignment } from './Assignment'
import { useNow } from './deadline'
import { hasRecap, type Draft } from './draft'
import { Done, Running } from './ExamPage'
import { changed, endsAt, type Exam, type Sheet } from './exams'
import type { Item, Task } from './tasks'

/** המורה עושה את מה שהכין, כמו תלמיד. שום דבר לא נשמר */
export function Try({ exam, draft, items, back }: { exam: boolean; draft: Draft; items: Item[]; back: string }) {
  const common = { id: 'try', title: draft.title, due: null, createdAt: Timestamp.now(), noHints: draft.noHints, noFormulas: draft.noFormulas, carried: draft.carried, tolerance: draft.tolerance }
  // נקבע בכניסה, כדי שהשעון לא יתחיל מחדש
  const [task] = useState<Task>(() => ({ ...common, items }))
  const [paper] = useState<Exam>(() => ({ ...common, minutes: draft.minutes, count: items.length, opens: null, g: draft.g, shuffle: draft.shuffle, lock: hasRecap(items) && !draft.allowFix }))
  const end = { href: back, name: 'חזרה לשליחה' }
  if (!exam) return <Assignment task={task} saved={undefined} back={end} />
  return <TryExam exam={paper} items={items} back={back} />
}

function TryExam({ exam, items, back }: { exam: Exam; items: Item[]; back: string }) {
  const [sheet, setSheet] = useState((): Sheet => ({ startedAt: Timestamp.now(), answers: {} }))
  const now = useNow(1000)
  if (sheet.submittedAt === undefined && endsAt(exam, sheet, now) > now)
    return <Running exam={exam} sheet={sheet} items={items} now={now} who="try" save={async (change) => setSheet((old) => changed(old, change))} submit={async (change) => setSheet((old) => ({ ...changed(old, change), submittedAt: Timestamp.now() }))} />
  return (
    <Done
      exam={exam}
      sheet={sheet}
      items={items}
      now={now}
      back={
        <div className="actions">
          <a className="button primary" href={back}>
            חזרה לשליחה
          </a>
        </div>
      }
    />
  )
}
