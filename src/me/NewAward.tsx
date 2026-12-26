import { doc, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { useSession } from '../account/session'
import { useFilming } from '../engine/film/filming'
import { awardUpdates, earnedAwards, oldCards, streakOf, ticketUpdates, waitingAwards } from '../game/awards'
import { splashGone } from '../nerdy/splash'
import { db } from '../shared/firebase'
import { goalKey, newPrizes } from '../../content/grove'
import { teachesClass } from '../game/card'
import { storyApples, useGrove } from '../game/grove'
import { useRoute } from '../shared/router'
import { dayOf } from '../study/plan'
import { GiftDialog } from './Gift'
import { onOpenGift } from './giftStore'
import { usePreloadAwards } from './preload'

/** סדר הפתיחה כשמחכות כמה: קודם הפרסים, ואחריהם הבחירות */
const ORDER = ['skin', 'card', 'ach', 'trophy', 'world', 'class', 'paint', 'boost', 'rank', 'pick', 'rare']
const order = (key: string) => ORDER.indexOf(key.split(':')[0]!)

/**
 * שומר בחשבון כל פרס חדש, מכל מקום שבו הושג, ומקפיץ עליו מתנה בכל מקום באתר, אחת אחרי השנייה,
 * אחרי שחלון החגיגה נסגר. בפעם הראשונה רק שומרים את מה שכבר יש, בלי מתנות.
 */
export function NewAward() {
  const session = useSession()
  const { uid } = session.user
  const { progress, skins } = session.profile
  const saved = session.profile.awards
  const earned = earnedAwards(progress, saved, streakOf(session.profile.daily, dayOf())).join(' ')
  const tickets = Object.keys(ticketUpdates(progress, saved) ?? {}).join(' ')
  const old = oldCards(progress)
  // מה שכבר ניסינו לשמור. כתיבה שנדחתה לא חוזרת בלולאה
  const tried = useRef(new Set<string>())
  usePreloadAwards()

  // היעדים של המטע הכיתתי שהגעתי אליהם ועוד לא קיבלתי. מורה לא משתתף
  const { classId } = session.profile
  const studies = classId && !teachesClass(session.actualRole, classId) ? classId : null
  const apples = storyApples(progress)
  const grove = useGrove(studies, { uid, apples })
  const goals = studies && grove && saved ? newPrizes(grove.total, grove.members, apples, saved).join(' ') : ''

  useEffect(() => {
    const prizes = awardUpdates(saved, earned ? earned.split(' ') : [], old)
    // על יעד 4 מקבלים גם קלף נדיר, שבוחרים כמו כל קלף נדיר
    const classPrizes = goals.split(' ').filter(Boolean).flatMap((n) => [goalKey(Number(n)), ...(n === '4' ? ['rare:grove'] : [])])
    const updates = { ...prizes, ...Object.fromEntries([...tickets.split(' ').filter(Boolean), ...classPrizes].map((key) => [key, false])) }
    if (!prizes && !tickets && !goals) return
    const keys = Object.keys(updates).filter((key) => !tried.current.has(key))
    if (saved && !keys.length) return
    if (!saved && tried.current.has('')) return
    for (const key of saved ? keys : ['']) tried.current.add(key)
    const change = saved ? Object.fromEntries(keys.map((key) => [`awards.${key}`, updates[key]])) : { awards: updates }
    updateDoc(doc(db, 'users', uid), change).catch((e) => console.warn('awards', e))
  }, [uid, earned, tickets, goals, saved])

  /** המתנה שעל המסך */
  const [current, setCurrent] = useState<string | null>(null)
  /** מתנות שכבר הוצגו, או שנדחו ל״אחר כך״. הן מחכות באוסף עד הכניסה הבאה */
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
  const waiting = waitingAwards(progress, saved, skins)
    .filter((key) => !skipped.has(key))
    .sort((a, b) => order(a) - order(b) || (a.startsWith('class:') ? a.localeCompare(b, 'en', { numeric: true }) : 0))

  // קופסה שלחצו עליה באוסף
  useEffect(() => onOpenGift(setCurrent), [])

  // באמצע מבחן לא קופצים
  const [area, page] = useRoute()
  const exam = (area === 'tasks' && !!page?.startsWith('exam-')) || (area === 'practice' && page === 'exam')
  const filming = useFilming()
  const next = !current && !exam && !filming ? waiting[0] : undefined

  useEffect(() => {
    if (!next) return
    let timer = 0
    let watch: MutationObserver | undefined
    let stopped = false
    // קצת אחרי שאין שום חלון פתוח, כדי לא לקפוץ לפני החגיגה של השלב
    const check = () => {
      clearTimeout(timer)
      if (!document.querySelector('dialog[open]')) timer = window.setTimeout(() => setCurrent(next), 700)
    }
    void splashGone.then(() => {
      if (stopped) return
      watch = new MutationObserver(check)
      watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
      check()
    })
    return () => {
      stopped = true
      watch?.disconnect()
      clearTimeout(timer)
    }
  }, [next])

  if (!current) return null
  return (
    <GiftDialog
      key={current}
      award={current}
      more={waiting.filter((key) => key !== current).length}
      onClose={(opened) => {
        // ״אחר כך״ דוחה את כולן
        setSkipped((old) => new Set([...old, current, ...(opened ? [] : waiting)]))
        setCurrent(null)
      }}
    />
  )
}
