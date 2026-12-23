/** fade הוא מעבר בין כפתורי הסרגל: המסך מתחלף ברכות במקומו, והתנועה היא של הסימון בסרגל */
export type Way = 'forward' | 'back' | 'fade'

/** סדר הכפתורים בסרגל התחתון, מימין לשמאל. עמודים שנפתחים מתוך אזור שייכים אליו */
const AREAS = [['', 'story'], ['practice'], ['class'], ['me', 'admin', 'messages', 'account']]

const parts = (hash: string) => hash.replace(/^#\/?/, '').split('/').filter(Boolean)

/**
 * איך עוברים. קדימה המסך החדש נכנס משמאל, כמו שקוראים בעברית, ובחזרה מימין.
 * בין כפתורי הסרגל המסכים מתחלפים בעמעום. בתוך אזור, כניסה פנימה היא קדימה ויציאה החוצה היא חזרה.
 * visited: האם הגיעו לכאן בכפתור ״אחורה״ של הטלפון.
 */
export function direction(from: string, to: string, visited: boolean): Way {
  const [a, b] = [parts(from), parts(to)]
  const area = (p: string[]) => AREAS.findIndex((names) => names.includes(p[0] ?? ''))
  const [x, y] = [area(a), area(b)]
  if (x >= 0 && y >= 0) {
    if (x !== y) return 'fade'
    const step = b.length - a.length
    if (step !== 0) return step > 0 ? 'forward' : 'back'
  }
  return visited ? 'back' : 'forward'
}

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

function fade(from: number, to: number) {
  const main = document.querySelector('main')
  if (!main?.animate) return Promise.resolve()
  return main.animate([{ opacity: from }, { opacity: to }], { duration: 100 }).finished.then(
    () => {},
    () => {},
  )
}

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
export const slideOut = (way: Way) => way === 'fade' ? fade(1, 0) : move('0', `${way === 'forward' ? far() : -far()}vw`, 'ease-in')
export const slideIn = (way: Way) => way === 'fade' ? fade(0, 1) : move(`${way === 'forward' ? -far() : far()}vw`, '0', 'ease-out')
