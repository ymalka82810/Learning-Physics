import { auth, LOCAL } from '../shared/firebase'

/**
 * התראות לטלפון כשהאתר סגור. השולח נמצא ב־server/push.
 * ריק: השולח עוד לא הותקן, וכל מה שקשור להתראות מוסתר.
 */
export const PUSH_URL: string = ''

export const pushAvailable = () =>
  PUSH_URL !== '' && !LOCAL && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** באייפון אפשר לקבל התראות רק אחרי שמוסיפים את האתר למסך הבית */
export const needsInstall = () => /iPhone|iPad/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches

async function call(body: Record<string, unknown>) {
  const token = await auth.currentUser?.getIdToken()
  const res = await fetch(PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`push ${res.status}`)
  return res.json()
}

const registration = () => navigator.serviceWorker.register('./sw.js')
const current = async () => (await registration()).pushManager.getSubscription()

export async function pushOn() {
  return pushAvailable() && Notification.permission === 'granted' && (await current()) !== null
}

const base64 = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const save = (subscription: PushSubscription, teaches: string[]) =>
  call({ action: 'device', endpoint: subscription.endpoint, p256dh: base64(subscription.getKey('p256dh')!), auth: base64(subscription.getKey('auth')!), teaches })

/** false כשהמשתמש או הדפדפן לא הרשו */
export async function turnOn(teaches: string[]) {
  if ((await Notification.requestPermission()) !== 'granted') return false
  const { key } = await call({ action: 'key' })
  const subscription = await (await registration()).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  await save(subscription, teaches)
  return true
}

export async function turnOff() {
  const subscription = await current()
  if (!subscription) return
  await call({ action: 'off', endpoint: subscription.endpoint })
  await subscription.unsubscribe()
}

// כל מה שלמטה קורה ברקע. תקלה בהתראות לא עוצרת את מה שהמשתמש עושה
const quietly = (work: () => Promise<unknown>) => (pushAvailable() ? work().catch((e) => console.warn('push', e)) : Promise.resolve())

/** בכל כניסה, כדי שמי שעבר כיתה או קיבל כיתה יקבל את ההתראות הנכונות */
export const refreshPush = (teaches: string[]) =>
  quietly(async () => {
    const subscription = Notification.permission === 'granted' ? await current() : null
    if (subscription) await save(subscription, teaches)
  })
export const pushTask = (classId: string, taskId: string) => quietly(() => call({ action: 'task', classId, taskId }))
export const pushMiss = (classId: string, taskId: string) => quietly(() => call({ action: 'miss', classId, taskId }))
export const pushDone = (classId: string, taskId: string) => quietly(() => call({ action: 'done', classId, taskId }))
/** ביציאה מהחשבון: המכשיר הזה מפסיק לקבל */
export const signOutPush = () => quietly(turnOff)
export const forgetPush = () =>
  quietly(async () => {
    await call({ action: 'forget' })
    await (await current())?.unsubscribe()
  })
