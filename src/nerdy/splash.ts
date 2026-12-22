import { loadingLines, pick } from '../../content/nerdy'

/** כמה זמן מסך הפתיחה נשאר לפחות, מרגע פתיחת הדף. בטלפון הטעינה עצמה לרוב ארוכה מזה. */
const SHOW_FOR = 2200

const splash = () => document.getElementById('splash')
export const splashShown = () => splash() !== null

/** מסך הפתיחה עצמו כתוב ב־index.html, כדי שיופיע עוד לפני שהקוד ירד. נגיעה סוגרת אותו. */
export function startSplash() {
  const line = document.getElementById('splash-line')
  if (line) line.textContent = `${pick(loadingLines)}…`
}

let gone: () => void
/** מתקיים כשמסך הפתיחה נסגר */
export const splashGone = new Promise<void>((resolve) => {
  gone = resolve
})

let closing = false
export function hideSplash() {
  const el = splash()
  if (!el || closing) return
  closing = true
  const close = () => {
    el.classList.add('done')
    window.setTimeout(() => {
      el.remove()
      gone()
    }, 350)
  }
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const timer = window.setTimeout(close, calm ? 0 : Math.max(0, SHOW_FOR - performance.now()))
  el.addEventListener('click', () => {
    window.clearTimeout(timer)
    close()
  })
}
