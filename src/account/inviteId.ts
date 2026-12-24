/** כתובת הדואר כמזהה של מינוי. ג'ימייל מתעלם מנקודות ומאותיות גדולות. אותו חישוב נמצא ב־firestore.rules */
export function inviteId(email: string) {
  const whole = email.trim().toLowerCase()
  const [name = '', domain] = whole.split('@')
  return domain === 'gmail.com' ? `${name.replace(/\./g, '')}@gmail.com` : whole
}

export const isEmail = (text: string) => /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(text.trim())
