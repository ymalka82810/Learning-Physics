import { auth, LOCAL } from '../shared/firebase'

/**
 * התראות מהדפדפן, גם כשהאתר סגור. השולח נמצא ב־server/push.
 * מול האמולטור אין שולח, וכל מה שקשור להתראות מוסתר, אלא אם נותנים כתובת ב־VITE_PUSH_URL.
 */
const PUSH_URL: string = import.meta.env.VITE_PUSH_URL ?? (LOCAL ? '' : 'https://tlwwkzihfhmvepbsjoso.supabase.co/functions/v1/physics-push')
const SENDING = PUSH_URL !== ''

/** מה אפשר לכבות לחוד. אותם שמות מופיעים ב־server/push/logic.ts */
export type Kind = 'messages' | 'tasks'
export const KINDS: Kind[] = ['messages', 'tasks']

/** באייפון אפשר לקבל התראות רק אחרי שמוסיפים את האתר למסך הבית */
const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
export const needsInstall = SENDING && apple && !window.matchMedia('(display-mode: standalone)').matches
/** הדפדפן יכול לקבל התראות. בדפדפן שבתוך וואטסאפ, למשל, אי אפשר */
export const canPush = SENDING && !needsInstall && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function call(body: Record<string, unknown>) {
  const token = await auth.currentUser?.getIdToken()
  const res = await fetch(PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
    // נשלח גם אם סוגרים את האתר מיד אחרי
    keepalive: true,
    signal: AbortSignal.timeout(15_000),
  })
  if (!res.ok) throw new Error(`push ${res.status}`)
  return res.json()
}

// המכשיר הזה: האם הדליקו בו התראות, אילו, והאם כבר ענו להצעה
const ON = 'push-on'
const OFF_KINDS = 'push-off-kinds'
const ASKED = 'push-asked'
const allowed = () => Notification.permission === 'granted'
export const pushOn = () => canPush && allowed() && localStorage.getItem(ON) !== null
export const pushBlocked = () => canPush && Notification.permission === 'denied'
export const shouldOffer = () => (canPush ? !pushOn() && !pushBlocked() : needsInstall) && localStorage.getItem(ASKED) === null
export const stopOffering = () => localStorage.setItem(ASKED, '1')
export const chosenKinds = () => {
  const off = localStorage.getItem(OFF_KINDS)?.split(',') ?? []
  return KINDS.filter((k) => !off.includes(k))
}

const registration = async () => {
  await navigator.serviceWorker.register('./sw.js')
  return navigator.serviceWorker.ready
}
const base64 = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

/** רושם את המכשיר אצל השולח. hello: לשלוח מיד התראה ראשונה, כדי שיראו שזה עובד */
async function save(teaches: string[], hello = false) {
  const manager = (await registration()).pushManager
  // הדפדפן מוחק לפעמים הרשמה ישנה, ואז נרשמים שוב
  const subscription =
    (await manager.getSubscription()) ?? (await manager.subscribe({ userVisibleOnly: true, applicationServerKey: (await call({ action: 'key' })).key }))
  await call({
    action: 'device',
    endpoint: subscription.endpoint,
    p256dh: base64(subscription.getKey('p256dh')!),
    auth: base64(subscription.getKey('auth')!),
    teaches,
    kinds: chosenKinds(),
    hello,
  })
}

/** תשובה מהר מזה פירושה שהדפדפן ענה לבד, בלי להציג בקשה */
const NOBODY_ASKED = 500

/** מה הדפדפן באמת ענה. מוצג למשתמש, כדי שאפשר יהיה לאבחן טלפון שאין לנו */
async function refusal(answer: string, ms: number) {
  const status = await navigator.permissions?.query({ name: 'notifications' }).then((s) => s.state, () => '?')
  const chrome = /Chrome\/(\d+)/.exec(navigator.userAgent)?.[1] ?? '?'
  const app = window.matchMedia('(display-mode: standalone)').matches ? 'app' : 'tab'
  return { silent: ms < NOBODY_ASKED, details: `${answer}/${Notification.permission}/${status}, ${ms}ms, Chrome ${chrome}, ${app}` }
}

/** null כשההתראות הודלקו, ואחרת פרטי הסירוב */
export async function turnOn(teaches: string[]) {
  const started = performance.now()
  const answer = await Notification.requestPermission()
  if (answer !== 'granted') return refusal(answer, Math.round(performance.now() - started))
  await save(teaches, true)
  localStorage.setItem(ON, '1')
  stopOffering()
  return null
}

export async function turnOff() {
  const subscription = await (await registration()).pushManager.getSubscription()
  if (subscription) {
    // קודם אצל הדפדפן, כדי שההתראות ייפסקו גם אם השולח לא עונה
    await subscription.unsubscribe()
    await call({ action: 'off', endpoint: subscription.endpoint }).catch((e) => console.warn('push', e))
  }
  localStorage.removeItem(ON)
  stopOffering()
}

export async function chooseKinds(kinds: Kind[], teaches: string[]) {
  localStorage.setItem(OFF_KINDS, KINDS.filter((k) => !kinds.includes(k)).join())
  await save(teaches)
}

// מכאן והלאה הכול קורה ברקע. תקלה בהתראות לא עוצרת את מה שהמשתמש עושה
const quietly = (work: () => Promise<unknown>) => work().then(() => {}, (e) => console.warn('push', e))

/** בכל כניסה, וכשעוברים כיתה או תפקיד, כדי לקבל את ההתראות הנכונות */
export const refreshPush = (teaches: string[]) => (pushOn() ? quietly(() => save(teaches)) : Promise.resolve())

/** מה קרה. נקרא אחרי שהדבר נשמר, כי השולח קורא אותו מהמסד ומחליט למי להודיע */
type PushEvent =
  | { action: 'chat'; classId: string; uid?: string; id: string }
  | { action: 'inquiry'; id: string; reply?: string }
  /** מטלה או מבחן שנשלחו, השתנו או נמחקו */
  | { action: 'tasks' | 'exams'; classId: string; id: string }
  | { action: 'work' | 'started'; classId: string; id: string }
  | { action: 'answered'; classId: string; id: string; uid: string }
  | { action: 'join' }
  | { action: 'approved' | 'manager'; uid: string }
/** גם ממכשיר שלא יכול לקבל התראות בעצמו */
export const tell = (event: PushEvent) => void (SENDING && quietly(() => call(event)))

/** ביציאה מהחשבון המכשיר מפסיק לקבל */
export const signOutPush = () => (pushOn() ? quietly(turnOff).then(() => localStorage.removeItem(ASKED)) : Promise.resolve())
/** במחיקת החשבון */
export const forgetPush = () => (SENDING ? quietly(() => call({ action: 'forget' })).then(signOutPush) : Promise.resolve())

/** לחיצה על התראה כשהאתר כבר פתוח */
export function startPush() {
  if ('serviceWorker' in navigator)
    navigator.serviceWorker.addEventListener('message', (e: MessageEvent<{ open?: string }>) => {
      if (e.data?.open) window.location.hash = e.data.open
    })
}
