import { collection, deleteDoc, doc, getDocsFromServer, onSnapshot, setDoc, type QuerySnapshot } from 'firebase/firestore'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { type Session } from '../account/session'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import type { Profile, Role } from '../shared/types'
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

  // הכי הרבה שהמטע צמח, לפי כל הכיתה. כשהכרטיסים לא נטענו נשאר מה ששמור אצלי
  const players = useSeenPlayers(classId, uid)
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

/** למורה אין ציונים, נקודות או כרטיס בכיתה. רק מורה של כיתה שגם לומד אצל מורה אחר הוא גם תלמיד */
export const isStudent = (role: Role | null, { classId }: Pick<Profile, 'classId'>) => !role || (role.role === 'class' && classId !== null && !teachesClass(role, classId))

/** מורה של הכיתה, ולכן לא בדירוג שלה. ניהול האתר לא משנה לעניין הזה. */
export const teachesClass = (role: Role | null, classId: string) =>
  !!role?.classIds.includes(classId)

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

const toPlayers = (cards: QuerySnapshot): Player[] =>
  cards.docs.map((d) => ({ uid: d.id, ...(d.data() as PlayerCard) })).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'he'))

/*
 * כל כרטיס בכיתה הוא קריאה מהמכסה היומית, ובכיתה של 60 זה 60 קריאות לכל טעינה. לכן רק מסך שמציג את
 * כל הכיתה (usePlayers) נשאר מחובר אליה. כל השאר מסתפקים במה שכבר נטען מאז שהאתר נפתח, ואם לא נטען
 * דבר, קוראים את הכיתה פעם אחת ביום בכל מכשיר.
 */
const seen = new Map<string, Player[]>()
const seenListeners = new Set<() => void>()
const fetching = new Set<string>()

function publish(classId: string, players: Player[]) {
  seen.set(classId, players)
  seenListeners.forEach((notify) => notify())
  return players
}

const subscribeSeen = (notify: () => void) => {
  seenListeners.add(notify)
  return () => void seenListeners.delete(notify)
}

/** חברי הכיתה כפי שנטענו לאחרונה מהשרת מאז שהאתר נפתח. null כשעוד לא נטענו, ואז אין להסיק מהם דבר */
export function useSeenPlayers(classId: string | null, uid: string): Player[] | null {
  const players = useSyncExternalStore(subscribeSeen, () => (classId ? (seen.get(classId) ?? null) : null))
  useEffect(() => {
    if (!classId || seen.has(classId) || fetching.has(classId)) return
    const key = `class-read:${uid}:${classId}`
    const today = new Date().toDateString()
    if (localStorage.getItem(key) === today) return
    fetching.add(classId)
    getDocsFromServer(collection(db, 'classes', classId, 'players'))
      .then((cards) => {
        publish(classId, toPlayers(cards))
        localStorage.setItem(key, today)
      })
      .catch((e) => console.warn('class', e))
      .finally(() => fetching.delete(classId))
  }, [classId, uid])
  return players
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
      fromServer<QuerySnapshot>((cards) => setFound({ classId, players: publish(classId, toPlayers(cards)) })),
      (e) => setError(errorText(e)),
    )
  }, [classId])
  return { players: found && found.classId === classId ? found.players : null, error }
}
