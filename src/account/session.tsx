import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  type User,
} from 'firebase/auth'
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { auth, db, LOCAL } from '../shared/firebase'
import { errorText } from '../shared/errors'
import { OWNER_UID } from '../shared/owner'
import type { Profile, Role, SavedRole } from '../shared/types'
import { useChosenView, viewOf, type View } from '../shared/view'
import { claimInvite } from './teacherInvites'

export interface Session {
  user: User
  profile: Profile
  /** איזה אתר מוצג: של מנהל האתר, של מורה או של תלמיד */
  view: View
  /** התפקיד בכיתות, לפי מה שמוצג. null אצל תלמיד, וגם אצל מנהל האתר כשהוא לא במצב מורה */
  role: Role | null
  /** התפקיד האמיתי, למה שנשמר, נשלח או נמחק. לפיו בודקים כללי האבטחה */
  actualRole: Role | null
}

type State = { status: 'loading' } | { status: 'out' } | { status: 'error'; message: string } | ({ status: 'in' } & Session)

const OWNER_ROLE: Role = { role: 'head' }

export function readRole(saved: SavedRole | undefined): Role | null {
  if (!saved) return null
  if (saved.role === 'head') return OWNER_ROLE
  const classIds = saved.classIds ?? (saved.classId ? [saved.classId] : [])
  return classIds.length > 0 ? { role: 'class', classIds } : null
}

const SessionContext = createContext<State>({ status: 'loading' })

export const useSessionState = () => useContext(SessionContext)

/** לשימוש במסכים שמוצגים רק אחרי כניסה. */
export function useSession(): Session {
  const state = useContext(SessionContext)
  if (state.status !== 'in') throw new Error('useSession מחוץ לאזור המחובר')
  return state
}

export async function signIn(localName = 'תלמיד לדוגמה') {
  if (LOCAL) {
    // מול האמולטור אין חלון של גוגל, ולכן נכנסים עם חשבון מדומה
    const id = localName.replace(/\s/g, '-')
    const email = `${encodeURIComponent(id).replace(/%/g, '').toLowerCase()}@example.com`
    const token = JSON.stringify({ sub: id, email, name: localName, email_verified: true })
    await signInWithCredential(auth, GoogleAuthProvider.credential(token))
    return
  }
  await signInWithPopup(auth, new GoogleAuthProvider())
}

async function ensureProfile(user: User) {
  const ref = doc(db, 'users', user.uid)
  const existing = await getDoc(ref)
  // הכללים דורשים את הדואר של חשבון גוגל עצמו
  const name = (user.displayName || 'בלי שם').slice(0, 120)
  if (existing.exists()) {
    await updateDoc(ref, { name, email: user.email, photo: user.photoURL, lastActive: serverTimestamp() })
    return
  }
  await setDoc(ref, {
    name,
    email: user.email,
    photo: user.photoURL,
    classId: null,
    joinCode: null,
    progress: {},
    lastPractice: null,
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
  })
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [role, setRole] = useState<Role | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const chosen = useChosenView()

  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setProfile(null)
        setRole(undefined)
        setError(null)
        setUser(next)
      }),
    [],
  )

  useEffect(() => {
    if (!user) return
    let active = true
    const fail = (e: unknown) => {
      // ביציאה ובמחיקת חשבון המאזינים מאבדים הרשאה רגע לפני שהם נסגרים
      if (active && auth.currentUser) setError(errorText(e))
    }
    const stops: (() => void)[] = []
    ensureProfile(user)
      .then(() => claimInvite(user))
      .then(() => {
        if (!active) return
        stops.push(
          onSnapshot(doc(db, 'users', user.uid), (s) => setProfile((s.data() as Profile | undefined) ?? null), fail),
          onSnapshot(doc(db, 'roles', user.uid), (s) => setRole(readRole(s.data() as SavedRole | undefined)), fail),
        )
      })
      .catch(fail)
    return () => {
      active = false
      for (const stop of stops) stop()
    }
  }, [user])

  let state: State = { status: 'loading' }
  if (error) state = { status: 'error', message: error }
  else if (user === null) state = { status: 'out' }
  else if (user && profile && role !== undefined) {
    const actualRole = user.uid === OWNER_UID ? OWNER_ROLE : role
    const view = viewOf(actualRole, chosen)
    state = { status: 'in', user, profile, view, role: view === 'teacher' ? actualRole : null, actualRole }
  }

  return <SessionContext value={state}>{children}</SessionContext>
}
