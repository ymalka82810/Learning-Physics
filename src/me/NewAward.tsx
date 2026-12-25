import { doc, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { useSession } from '../account/session'
import { awardUpdates, earnedAwards, oldCards, streakOf, ticketUpdates } from '../game/awards'
import { db } from '../shared/firebase'
import { dayOf } from '../study/plan'
import { GiftDialog, GiftPile } from './Gift'

/** יותר מתנות מזה בבת אחת לא קופצות אחת אחרי השנייה */
const MANY = 3

/**
 * שומר בחשבון כל פרס חדש, מכל מקום שבו הושג, ומציג עליו מתנה אחרי שחלון החגיגה נסגר.
 * בפעם הראשונה רק שומרים את מה שכבר יש, בלי מתנות.
 */
export function NewAward() {
  const session = useSession()
  const { uid } = session.user
  const saved = session.profile.awards
  const earned = earnedAwards(session.profile.progress, saved, streakOf(session.profile.daily, dayOf())).join(' ')
  const tickets = Object.keys(ticketUpdates(session.profile.progress, saved) ?? {}).join(' ')
  const old = oldCards(session.profile.progress)
  const [queue, setQueue] = useState<string[]>([])
  const [free, setFree] = useState(false)
  // מה שכבר ניסינו לשמור. כתיבה שנדחתה לא חוזרת בלולאה
  const tried = useRef(new Set<string>())

  useEffect(() => {
    const prizes = awardUpdates(saved, earned ? earned.split(' ') : [], old)
    const updates = { ...prizes, ...Object.fromEntries(tickets.split(' ').filter(Boolean).map((key) => [key, false])) }
    if (!prizes && !tickets) return
    const keys = Object.keys(updates).filter((key) => !tried.current.has(key))
    if (saved && !keys.length) return
    if (!saved && tried.current.has('')) return
    for (const key of saved ? keys : ['']) tried.current.add(key)
    const change = saved ? Object.fromEntries(keys.map((key) => [`awards.${key}`, updates[key]])) : { awards: updates }
    updateDoc(doc(db, 'users', uid), change).catch((e) => console.warn('awards', e))
    const gifts = keys.filter((key) => saved && !updates[key])
    if (gifts.length) setQueue((old) => [...old, ...gifts])
  }, [uid, earned, tickets, saved])

  const waiting = queue.length > 0 && !free
  useEffect(() => {
    if (!waiting) return
    let timer = 0
    // קצת אחרי שאין שום חלון פתוח, כדי לא לקפוץ לפני החגיגה של השלב
    const check = () => {
      clearTimeout(timer)
      if (!document.querySelector('dialog[open]')) timer = window.setTimeout(() => setFree(true), 700)
    }
    const watch = new MutationObserver(check)
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
    check()
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [waiting])

  const [key] = queue
  // מתנה שכבר נפתחה (באוסף או במכשיר אחר) לא מוצגת שוב
  const opened = !!key && saved?.[key] === true
  useEffect(() => {
    if (opened && !free) setQueue((old) => old.slice(1))
  }, [opened, free])

  if (!free || !key) return null
  if (queue.length > MANY)
    return (
      <GiftPile
        count={queue.length}
        onClose={() => {
          setQueue([])
          setFree(false)
        }}
      />
    )
  return (
    <GiftDialog
      key={key}
      award={key}
      onClose={(opened) => {
        // ״אחר כך״ דוחה את כולן. הן מחכות באוסף
        setQueue((old) => (opened ? old.slice(1) : []))
        setFree(false)
      }}
    />
  )
}
