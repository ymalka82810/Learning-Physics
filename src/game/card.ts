import { collection, deleteDoc, doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import type { Profile } from '../shared/types'
import { gameState } from './rules'

/** הסטטיסטיקות שכל אחד בוחר אם להראות לכיתה */
export interface Stats {
  record: { wins: number; losses: number }
  rate: number
  streak: number
  items: string[]
}
export type StatKey = keyof Stats
export const STAT_KEYS: readonly StatKey[] = ['record', 'rate', 'streak', 'items']

/** מה שהכיתה רואה. סטטיסטיקה מוסתרת לא נשמרת כאן בכלל, ולכן אף תלמיד אחר לא יכול לקרוא אותה. */
export interface PlayerCard {
  name: string
  /** התמונה מחשבון גוגל. חסרה אצל מי שאין לו */
  photo?: string
  points: number
  stats: Partial<Stats>
}
export interface Player extends PlayerCard {
  uid: string
}

export function buildCard(profile: Profile, shown: readonly StatKey[]): PlayerCard {
  const game = gameState(profile.progress)
  const all: Stats = {
    record: { wins: game.wins, losses: game.losses },
    rate: game.rate ?? 0,
    streak: game.streak,
    items: game.items.map((i) => i.id),
  }
  return {
    name: profile.name,
    ...(profile.photo && { photo: profile.photo }),
    points: game.points,
    stats: Object.fromEntries(shown.map((key) => [key, all[key]])),
  }
}

/** השוואה שלא תלויה בסדר השדות, כי Firestore מחזיר אותם בסדר אחר */
export function sameCard(a: PlayerCard, b: PlayerCard) {
  const print = ({ name, photo, points, stats }: PlayerCard) =>
    JSON.stringify([
      name,
      photo ?? null,
      points,
      stats.record ? [stats.record.wins, stats.record.losses] : null,
      stats.rate ?? null,
      stats.streak ?? null,
      stats.items ?? null,
    ])
  return print(a) === print(b)
}

/** true כשכללי האבטחה שמרשים תמונה בכרטיס עוד לא פורסמו, ואז שומרים בלי תמונה */
let noPhotos = false

const cardRef = (classId: string, uid: string) => doc(db, 'classes', classId, 'players', uid)

export interface MyCard {
  shown: StatKey[]
  /** false עד שהכרטיס נטען, או כשאין כיתה */
  ready: boolean
  error: string | null
  setShown: (key: StatKey, on: boolean) => void
}

/** שומר שהכרטיס בכיתה יהיה תמיד מעודכן לפי ההתקדמות. מופעל פעם אחת, כל עוד מחוברים. */
export function useMyCard({ user, profile, actualRole }: Session): MyCard {
  const { uid } = user
  useHeadCards(uid, profile, actualRole?.role === 'head')
  const { classId } = profile
  const [card, setCard] = useState<PlayerCard | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCard(undefined)
    setError(null)
    if (!classId) return
    return onSnapshot(
      cardRef(classId, uid),
      (s) => {
        // בלי חיבור לא יודעים אם יש כרטיס, ואסור לדרוס את הבחירות שכבר נשמרו
        if (!s.exists() && s.metadata.fromCache) return
        setCard((s.data() as PlayerCard | undefined) ?? null)
      },
      (e) => setError(errorText(e)),
    )
  }, [classId, uid])

  const shown = STAT_KEYS.filter((key) => card?.stats[key] !== undefined)

  function publish(next: PlayerCard) {
    if (!classId) return
    const { photo, ...plain } = next
    const card = noPhotos ? plain : next
    setCard(card)
    // אחרי כישלון לא מנסים שוב לבד, כדי לא להיכנס ללולאה
    setDoc(cardRef(classId, uid), card).catch((e) => {
      if (!photo || noPhotos || (e as { code?: string }).code !== 'permission-denied') return setError(errorText(e))
      noPhotos = true
      publish(plain)
    })
  }

  useEffect(() => {
    if (!classId || card === undefined || error) return
    const wanted = buildCard(profile, shown)
    if (noPhotos) delete wanted.photo
    if (!card || !sameCard(card, wanted)) publish(wanted)
  }, [classId, card, error, profile])

  return {
    shown,
    ready: card !== undefined && !error,
    error,
    setShown: (key, on) => publish(buildCard(profile, STAT_KEYS.filter((k) => (k === key ? on : shown.includes(k))))),
  }
}

/**
 * מנהל ראשי שלא הצטרף לכיתה מופיע בלוח של כל כיתה, בלי צעדים נוספים.
 * מי שהצטרף לכיתה מופיע רק בה, והכרטיסים שלו בכיתות האחרות נמחקים.
 */
function useHeadCards(uid: string, profile: Profile, head: boolean) {
  useEffect(() => {
    if (!head) return
    // כישלון כאן (למשל כללי אבטחה שעוד לא פורסמו) לא עוצר שום דבר אחר באתר
    const skip = (e: unknown) => console.warn('card', e)
    return onSnapshot(
      collection(db, 'classes'),
      (classes) => {
        for (const { id } of classes.docs) {
          if (id === profile.classId) continue
          const ref = cardRef(id, uid)
          if (profile.classId) {
            deleteDoc(ref).catch(skip)
            continue
          }
          getDoc(ref)
            .then((s) => {
              const old = s.data() as PlayerCard | undefined
              const wanted = buildCard(profile, STAT_KEYS.filter((key) => old?.stats[key] !== undefined))
              if (!old || !sameCard(old, wanted)) return setDoc(ref, wanted)
            })
            .catch(skip)
        }
      },
      skip,
    )
  }, [uid, head, profile])
}

/** כל חברי הכיתה, מהגבוה לנמוך בנקודות. */
export function usePlayers(classId: string | null) {
  const [players, setPlayers] = useState<Player[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setPlayers(null)
    setError(null)
    if (!classId) return
    return onSnapshot(
      collection(db, 'classes', classId, 'players'),
      (found) =>
        setPlayers(
          found.docs
            .map((d) => ({ uid: d.id, ...(d.data() as PlayerCard) }))
            .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'he')),
        ),
      (e) => setError(errorText(e)),
    )
  }, [classId])
  return { players, error }
}
