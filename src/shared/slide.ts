import { flushSync } from 'react-dom'

export type Way = 'forward' | 'back'

/** סדר הכפתורים בסרגל התחתון, מימין לשמאל. עמודים שנפתחים מתוך אזור שייכים אליו. classes ו־inbox הם של מנהל האתר */
const AREAS = [['', 'tasks', 'classes'], ['class', 'messages', 'admin', 'inbox'], ['me', 'account']]

/** ההודעות והניהול נמצאים בתוך אזור הכיתה, והפניות על האתר בתוך ההגדרות, מדרגה אחת פנימה */
const parts = (hash: string) => {
  const found = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  // עולם בונוס נמצא מדרגה אחת פנימה מהמפה, באותה מדרגה של שלב
  if (found[0] === 'story' && found[1] === 'world') return ['', 'story', 'world']
  // הסיפור, התרגול והמשחקים הם שלושה אזורים נפרדים, מדרגה אחת פנימה ממסך הבית
  if (['story', 'bonus', 'practice', 'games'].includes(found[0]!)) return ['', ...found]
  if (found[0] === 'messages' && found[1] === 'site') return ['me', 'settings', ...found.slice(1)]
  return found[0] === 'messages' || found[0] === 'admin' ? ['class', ...found] : found
}

/**
 * לאן מחליקים. קדימה המסך החדש נכנס משמאל, כמו שקוראים בעברית, ובחזרה מימין.
 * בין כפתורי הסרגל מחליקים לצד שבו נמצא הכפתור. בתוך אזור, כניסה פנימה היא קדימה ויציאה החוצה היא חזרה.
 * visited: האם הגיעו לכאן בכפתור ״אחורה״ של הטלפון.
 */
export function direction(from: string, to: string, visited: boolean): Way {
  const [a, b] = [parts(from), parts(to)]
  const area = (p: string[]) => AREAS.findIndex((names) => names.includes(p[0] ?? ''))
  const [x, y] = [area(a), area(b)]
  if (x >= 0 && y >= 0) {
    const step = y - x || b.length - a.length
    if (step !== 0) return step > 0 ? 'forward' : 'back'
  }
  return visited ? 'back' : 'forward'
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

/** מזיז את המסך עצמו. left ולא transform, כי transform מזיז גם כפתורים שמקובעים לתחתית המסך */
function move(from: string, to: string, easing: string) {
  const main = document.querySelector('main')
  if (!main?.animate) return Promise.resolve()
  const at = (left: string) => ({ position: 'relative', left, opacity: calm.matches && left !== '0' ? 0 : 1 })
  return main.animate([at(from), at(to)], { duration: 190, easing }).finished.then(
    () => {},
    () => {},
  )
}

const far = () => (calm.matches ? 24 : 100)
export const slideOut = (way: Way) => move('0', `${way === 'forward' ? far() : -far()}vw`, 'ease-in')
export const slideIn = (way: Way) => move(`${way === 'forward' ? -far() : far()}vw`, '0', 'ease-out')

/**
 * אותה החלקה למסך שנפתח מעל העמוד בלי לשנות כתובת, כמו דירוג המטע. change פותח או סוגר אותו.
 * data-cover: המסך מכסה גם את הסרגל התחתון, ולכן הסרגל זז יחד עם העמוד ולא נשאר מעליו.
 */
export function slideOver(way: Way, change: () => void) {
  if (!document.startViewTransition) return change()
  const root = document.documentElement
  root.dataset.nav = way
  root.removeAttribute('data-tabs')
  root.setAttribute('data-cover', '')
  const transition = document.startViewTransition(() => flushSync(change))
  transition.ready.catch(() => {})
  transition.finished.finally(() => root.removeAttribute('data-cover'))
}
