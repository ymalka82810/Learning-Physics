import { useLayoutEffect, useRef } from 'react'
import { isFocused } from '../focus/fullscreen'

/** האם יש משהו נגלל בין המקום שנגעו בו לבין הדף. שדות טקסט וסרגל ההקלטה נגררים בעצמם */
function canDrag(from: Element | null) {
  for (let el = from; el && el !== document.body; el = el.parentElement) {
    if (el instanceof HTMLInputElement) return true
    if (el.scrollHeight > el.clientHeight && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true
  }
  return false
}

/** גרירה במקום שאין בו מה לגלול מזיזה את כל המסך או מרעננת את הדף, ולכן עוצרים אותה */
function hold(e: TouchEvent) {
  // שתי אצבעות או מסך מוגדל: זו הגדלה, ולא נוגעים בה
  if (e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01) return
  if (e.cancelable && !canDrag(e.target as Element)) e.preventDefault()
}

/**
 * בדפדפן שיש בו סרגל בתחתית, המקלדת מסתירה את הסרגל אבל visualViewport ממשיך להחסיר אותו, ונשאר פס ריק מעל המקלדת
 * (brave/brave-browser#60074). כשהדף עצמו מתכווץ הגובה נכון. רק בצ'אט: במסכים אחרים הסרגלים התחתונים היו עולים על המקלדת.
 * לא במסך מלא: שם אין סרגל, ודווקא הכיווץ של הדף משאיר פס ריק.
 */
function shrinkWithKeyboard() {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]')
  if (!meta) return
  const before = meta.content
  const set = () => void (meta.content = isFocused() ? before : `${before}, interactive-widget=resizes-content`)
  set()
  document.addEventListener('fullscreenchange', set)
  return () => {
    document.removeEventListener('fullscreenchange', set)
    meta.content = before
  }
}

/** מתאים את הגובה למקום שנשאר מעל המקלדת של הטלפון, ומחזיק את המסך במקום */
export function useKeyboardFit() {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(shrinkWithKeyboard, [])
  useLayoutEffect(() => {
    document.addEventListener('touchmove', hold, { passive: false })
    return () => document.removeEventListener('touchmove', hold)
  }, [])
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const place = () => {
      // בהגדלה בשתי אצבעות החלון קטן, אבל זו לא מקלדת
      if (view.scale > 1.01) return
      ref.current?.style.setProperty('--view-height', `${view.height}px`)
      ref.current?.style.setProperty('--view-top', `${view.offsetTop}px`)
    }
    place()
    view.addEventListener('resize', place)
    view.addEventListener('scroll', place)
    return () => {
      view.removeEventListener('resize', place)
      view.removeEventListener('scroll', place)
    }
  }, [])
  return ref
}
