import { Loading } from '../nerdy/Loading'
import './screenReady.css'

/*
 * מסך מוצג רק אחרי שהתמונות שלו ירדו, כדי שלא ייראה חלקי ואז יתמלא. עד אז main מוסתר ומעליו התפוח שקופץ.
 * מחכים לתמונות שבגובה המסך, לציורי רקע שכתובים ב־style, ולמי שמסומן ב־data-loading או מציג <Loading />.
 */

/** אחרי הזמן הזה מציגים בכל מקרה, כדי שרשת תקועה או תמונה חסומה לא ינעלו את המסך */
const GIVE_UP = 8000

const backgrounds = new Map<string, 'loading' | 'done'>()

function backgroundReady(url: string) {
  const known = backgrounds.get(url)
  if (known) return known === 'done'
  backgrounds.set(url, 'loading')
  const image = new Image()
  image.onload = image.onerror = () => backgrounds.set(url, 'done')
  image.src = url
  return false
}

const onScreen = (el: Element) => {
  // רק לפי הגובה: בזמן ההחלקה בדפדפן ישן המסך נמצא בצד
  const box = el.getClientRects()[0]
  return !!box && box.bottom > 0 && box.top < window.innerHeight && (el.checkVisibility?.() ?? true)
}

/** התמונות שעל המסך, או null כשעוד חסר משהו */
function arrived(root: Element): HTMLImageElement[] | null {
  let missing = !!root.querySelector('.loading, [data-loading]')
  const images = [...root.querySelectorAll('img')].filter(onScreen)
  for (const image of images)
    if (!image.complete) {
      // תמונה עצלה לא מתחילה לרדת כשהדפדפן לא מצייר, ולכן מבקשים אותה עכשיו
      image.loading = 'eager'
      missing = true
    }
  for (const el of root.querySelectorAll<HTMLElement>('[style*="url("]')) {
    if (!onScreen(el)) continue
    // כשיש כמה שכבות, האחרונה היא הציור הקטן שמתחת, ומספיק לחכות לו
    const url = [...el.style.backgroundImage.matchAll(/url\(["']?([^"')]+)/g)].at(-1)?.[1]
    if (url && !url.startsWith('#') && !backgroundReady(url)) missing = true
  }
  return missing ? null : images
}

let turn = 0

/**
 * מסתיר את המסך עד שהתמונות שלו מוכנות. painted מתקיים כשאפשר לצייר (המוכן, או אחרי grace עם התפוח),
 * ו־ready כשהמסך עצמו גלוי. מעבר למסך נוסף מבטל את ההמתנה הקודמת.
 */
export function holdForImages(grace: number) {
  const mine = ++turn
  const root = document.documentElement
  let painted!: () => void
  let ready!: () => void
  const waits = { painted: new Promise<void>((done) => (painted = done)), ready: new Promise<void>((done) => (ready = done)) }
  const reveal = () => {
    if (mine === turn) root.removeAttribute('data-waiting')
    painted()
    ready()
  }
  const started = performance.now()
  root.setAttribute('data-waiting', '')
  // setTimeout ולא requestAnimationFrame: בזמן צילום המסך להחלקה הדפדפן לא מצייר
  const look = () => {
    if (mine !== turn) return reveal()
    const main = document.querySelector('main')
    const images = main && arrived(main)
    const late = performance.now() - started
    if (late >= GIVE_UP) return reveal()
    if (images || !main) {
      // מפענחים לפני שמגלים, כדי שהתמונה תצויר יחד עם המסך
      const decoded = Promise.all((images ?? []).map((i) => i.decode().catch(() => {})))
      void Promise.race([decoded, new Promise((done) => setTimeout(done, 1000))]).then(reveal)
      return
    }
    if (late >= grace) painted()
    window.setTimeout(look, 50)
  }
  look()
  return waits
}

/** התפוח שמעל מסך שעוד נטען. נמצא מחוץ ל־main, שמוסתר בזמן הזה */
export function ScreenWait() {
  return (
    <div className="screen-wait">
      <Loading />
    </div>
  )
}
