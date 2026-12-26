import { collection, deleteDoc, doc, onSnapshot, setDoc, type QuerySnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { readRole, type Session } from '../account/session'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import type { Profile, Role, SavedRole } from '../shared/types'
import { chosenFrame } from './awards'
import { groveOf, storyApples } from './grove'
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
  /** המסגרת שנבחרה לתמונה. חסרה אצל מי שמשתמש במסגרת של הדרגה */
  frame?: string
  points: number
  /** תפוחי הסיפור, שנספרים למטע של הכיתה. חסר בכרטיס שנשמר לפני שהיה מטע */
  apples?: number
  /** כמה צמחים קטנים כבר היו במטע (יעד נחשב כשמונה). לא יורד כשמצטרפים תלמידים */
  grown?: number
  stats: Partial<Stats>
}
export interface Player extends PlayerCard {
  uid: string
}

export function buildCard(profile: Profile, shown: readonly StatKey[]): PlayerCard {
  const game = gameState(profile.progress)
  const frame = chosenFrame(profile)
  const all: Stats = {
    record: { wins: game.wins, losses: game.losses },
    rate: game.rate ?? 0,
    streak: game.streak,
    items: game.items.map((i) => i.id),
  }
  return {
    name: profile.name,
    ...(profile.photo && { photo: profile.photo }),
    ...(frame && { frame }),
    points: game.points,
    apples: storyApples(profile.progress),
    stats: Object.fromEntries(shown.map((key) => [key, all[key]])),
  }
}

/** השוואה שלא תלויה בסדר השדות, כי Firestore מחזיר אותם בסדר אחר */
export function sameCard(a: PlayerCard, b: PlayerCard) {
  const print = ({ name, photo, frame, points, apples, grown, stats }: PlayerCard) =>
    JSON.stringify([
      name,
      photo ?? null,
      frame ?? null,
      points,
      apples ?? null,
      grown ?? null,
      stats.record ? [stats.record.wins, stats.record.losses] : null,
      stats.rate ?? null,
      stats.streak ?? null,
      stats.items ?? null,
    ])
  return print(a) === print(b)
}

/** true כשכללי האבטחה שמרשים תמונה, מסגרת, תפוחים ומטע בכרטיס עוד לא פורסמו, ואז שומרים בלעדיהן */
let noExtras = false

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
  useStaleCards(uid, profile.classId, actualRole?.role === 'head')
  // הכיתה שבה מופיעים בדירוג: זו שלומדים בה, אם לא מלמדים בה
  const teaching = profile.classId !== null && teachesClass(actualRole, profile.classId)
  const classId = teaching ? null : profile.classId
  useEffect(() => {
    if (teaching) deleteDoc(cardRef(profile.classId!, uid)).catch((e) => console.warn('card', e))
  }, [teaching, profile.classId, uid])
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
    const { photo, frame, apples, grown, ...plain } = next
    const card = noExtras ? plain : next
    setCard(card)
    // אחרי כישלון לא מנסים שוב לבד, כדי לא להיכנס ללולאה
    setDoc(cardRef(classId, uid), card).catch((e) => {
      if (!(photo || frame || apples !== undefined || grown !== undefined) || noExtras || (e as { code?: string }).code !== 'permission-denied') return setError(errorText(e))
      noExtras = true
      publish(plain)
    })
  }

  // הכי הרבה שהמטע צמח, לפי כל הכיתה. עד שהכרטיסים נטענו נשאר מה ששמור אצלי
  const { players } = usePlayers(classId)
  const grown = Math.max(card?.grown ?? 0, players ? groveOf(players, { uid, apples: storyApples(profile.progress) }).small : 0)
  const build = (keys: readonly StatKey[]): PlayerCard => ({ ...buildCard(profile, keys), ...(grown > 0 && { grown }) })

  useEffect(() => {
    if (!classId || card === undefined || error) return
    const wanted = build(shown)
    if (noExtras) {
      delete wanted.photo
      delete wanted.frame
      delete wanted.apples
      delete wanted.grown
    }
    if (!card || !sameCard(card, wanted)) publish(wanted)
  }, [classId, card, error, profile, grown])

  return {
    shown,
    ready: card !== undefined && !error,
    error,
    setShown: (key, on) => publish(build(STAT_KEYS.filter((k) => (k === key ? on : shown.includes(k))))),
  }
}

/** מורה של הכיתה, ולכן לא בדירוג שלה. ניהול האתר לא משנה לעניין הזה. */
export const teachesClass = (role: Role | null, classId: string) =>
  role?.role === 'class' && role.classIds.includes(classId)

/**
 * מורים לא מופיעים בדירוג. כרטיס של מורה שנשמר קודם נמחק כשמנהל האתר מחובר,
 * כי רק הוא רואה מי מלמד איזו כיתה. מורה שנכנס מוחק גם בעצמו את הכרטיס שלו, ב־useMyCard.
 * נמחקים גם הכרטיסים שלו עצמו בכיתות שהוא לא לומד בהן, שנשמרו כשהופיע בכל לוח.
 */
function useStaleCards(uid: string, ownClass: string | null, head: boolean) {
  useEffect(() => {
    if (!head) return
    // כישלון כאן (למשל כללי אבטחה שעוד לא פורסמו) לא עוצר שום דבר אחר באתר
    const skip = (e: unknown) => console.warn('card', e)
    const remove = (classId: string, of: string) => void deleteDoc(cardRef(classId, of)).catch(skip)
    const stops = [
      onSnapshot(
        collection(db, 'classes'),
        (classes) => classes.docs.forEach((c) => c.id !== ownClass && remove(c.id, uid)),
        skip,
      ),
      onSnapshot(
        collection(db, 'roles'),
        (roles) =>
          roles.docs.forEach((d) => {
            const role = readRole(d.data() as SavedRole)
            if (role?.role === 'class') role.classIds.forEach((classId) => remove(classId, d.id))
          }),
        skip,
      ),
    ]
    return () => stops.forEach((stop) => stop())
  }, [uid, ownClass, head])
}

/**
 * מעביר הלאה רק מהרגע שהשרת ענה. לפני כן Firestore מחזיר את מה שכבר בזיכרון, למשל את הכרטיס שלי בלבד,
 * ואז כיתה שלמה נראית ככיתה של תלמיד אחד והמטע מגיע ליעדים שלא הגיעו אליהם.
 * דורש includeMetadataChanges, אחרת תשובה של השרת שזהה לזיכרון לא מגיעה.
 */
export function fromServer<S extends { metadata: { fromCache: boolean } }>(next: (snapshot: S) => void) {
  let synced = false
  return (snapshot: S) => {
    synced ||= !snapshot.metadata.fromCache
    if (synced) next(snapshot)
  }
}

/** כל חברי הכיתה, מהגבוה לנמוך בנקודות. */
export function usePlayers(classId: string | null) {
  const [found, setFound] = useState<{ classId: string; players: Player[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setFound(null)
    setError(null)
    if (!classId) return
    return onSnapshot(
      collection(db, 'classes', classId, 'players'),
      { includeMetadataChanges: true },
      fromServer<QuerySnapshot>((cards) =>
        setFound({
          classId,
          players: cards.docs
            .map((d) => ({ uid: d.id, ...(d.data() as PlayerCard) }))
            .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'he')),
        }),
      ),
      (e) => setError(errorText(e)),
    )
  }, [classId])
  return { players: found && found.classId === classId ? found.players : null, error }
}
