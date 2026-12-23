// מציג התראות כשהאתר סגור. לא שומר שום דבר במטמון, כדי שעדכונים לאתר יגיעו מיד
self.addEventListener('push', (event) => {
  const note = event.data.json()
  event.waitUntil(
    self.registration.showNotification(note.title, { body: note.body, tag: note.tag, data: note.path, icon: './icon.svg', dir: 'rtl', lang: 'he' }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(`./#/${event.notification.data}`, self.registration.scope).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([open]) => {
      if (!open) return self.clients.openWindow(url)
      await open.focus()
      return open.navigate(url).catch(() => self.clients.openWindow(url))
    }),
  )
})
