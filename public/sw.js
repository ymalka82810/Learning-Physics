// מציג את ההתראות, גם כשהאתר סגור. לא שומר שום דבר במטמון, כדי שעדכונים לאתר יגיעו מיד.
// התוכן נכתב ב־server/push/logic.ts, והלחיצה נפתחת דרך src/push/push.ts
self.addEventListener('install', () => self.skipWaiting())

// ספארי דורש להציג כל התראה שהגיעה, ומבטל את ההרשאה אם לא
const mustShow = /Safari\//.test(self.navigator.userAgent) && !/Chrom(e|ium)\//.test(self.navigator.userAgent)
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })

self.addEventListener('push', (event) => {
  const note = event.data.json()
  const show = async () => {
    // מי שמסתכל עכשיו באתר כבר רואה מה חדש
    if (!note.always && !mustShow && (await windows()).some((w) => w.focused)) return
    await self.registration.showNotification(note.title, {
      body: note.body,
      tag: note.tag,
      renotify: !note.quiet,
      data: `#/open/${note.view}/${note.path}`,
      icon: './icon-192.png',
      badge: './badge.png',
      dir: 'rtl',
      lang: 'he',
    })
  }
  event.waitUntil(show())
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const hash = event.notification.data
  event.waitUntil(
    windows().then(async ([open]) => {
      if (!open) return self.clients.openWindow(new URL(`./${hash}`, self.registration.scope).href)
      // הודעה ולא טעינה מחדש, כדי שאזהרת היציאה מאמצע מבחן תעבוד
      open.postMessage({ open: hash })
      return open.focus()
    }),
  )
})
