import { useEffect, useState } from 'react'
import { loadClasses, type ClassInfo } from '../admin/data'
import { useSession } from '../account/session'
import { Confirm } from '../shared/Confirm'
import { Empty, Framed } from '../shared/Framed'
import type { News } from '../shared/types'
import { deleteNews, isUnread, markNewsSeen } from './news'
import { when } from './when'

/** הודעות לכיתה מלפני שהיה צ'אט. קוראים אותן, ומנהל יכול גם למחוק. */
export function OldNewsPage({ news }: { news: News[] }) {
  const { user, profile, role } = useSession()
  // מה שהיה חדש בכניסה לעמוד נשאר מסומן כל עוד הוא פתוח
  const [seenBefore] = useState(profile.newsSeen)
  const unread = news.some((n) => isUnread(n, profile.newsSeen))
  useEffect(() => {
    if (unread) markNewsSeen(user.uid).catch(console.error)
  }, [unread, user.uid])
  const [classes, setClasses] = useState<ClassInfo[]>([])
  useEffect(() => {
    if (role) loadClasses(role).then(setClasses, console.error)
  }, [role])
  const canDelete = (n: News) => !!role?.classIds.includes(n.classId)

  return (
    <Framed>
      {news.length === 0 && <Empty picture="apple">אין הודעות ישנות.</Empty>}
      {news.map((n) => (
        <div key={n.id} className="card">
          <p className="row">
            <small>
              {[classes.find((c) => c.id === n.classId)?.name, n.name, when(n.at)].filter(Boolean).join(', ')}
            </small>
            {isUnread(n, seenBefore) && <span className="tag">חדשה</span>}
          </p>
          <p className="message">{n.text}</p>
          {canDelete(n) && (
            <Confirm label="מחיקה" className="button small delete" title="למחוק את ההודעה?" action="כן, למחוק" onConfirm={() => deleteNews(n.id)}>
              <p>היא תיעלם אצל כל הכיתה.</p>
            </Confirm>
          )}
        </div>
      ))}
    </Framed>
  )
}
