import { useLayoutEffect, useRef } from 'react'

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
 * מצמיד את תחתית השיחה למקלדת של הטלפון, ומחזיק את המסך במקום.
 * כל עוד השיחה פתוחה, מבקשים מהדפדפן להקטין את הדף עצמו כשהמקלדת נפתחת (interactive-widget),
 * ואז ה־CSS מסתדר לבד. בדפדפן שלא עושה את זה (אייפון) מחשבים את הגובה לפי החלק שנשאר גלוי.
 */
export function useKeyboardFit() {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    document.addEventListener('touchmove', hold, { passive: false })
    return () => document.removeEventListener('touchmove', hold)
  }, [])
  useLayoutEffect(() => {
    const meta = document.querySelector('meta[name="viewport"]')
    const before = meta?.getAttribute('content')
    if (!meta || !before) return
    meta.setAttribute('content', `${before}, interactive-widget=resizes-content`)
    return () => meta.setAttribute('content', before)
  }, [])
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const iphone = CSS.supports('-webkit-touch-callout', 'none')
    const place = () => {
      // בהגדלה בשתי אצבעות החלון קטן, אבל זו לא מקלדת
      if (view.scale > 1.01) return
      const style = ref.current?.style
      if (keyboardCovers(window.innerHeight, view.height, iphone)) {
        style?.setProperty('--view-height', `${view.height}px`)
        style?.setProperty('--view-top', `${view.offsetTop}px`)
      } else {
        style?.removeProperty('--view-height')
        style?.removeProperty('--view-top')
      }
    }
    place()
    view.addEventListener('resize', place)
    view.addEventListener('scroll', place)
    window.addEventListener('resize', place)
    return () => {
      view.removeEventListener('resize', place)
      view.removeEventListener('scroll', place)
      window.removeEventListener('resize', place)
    }
  }, [])
  return ref
}

/**
 * האם המקלדת מכסה חלק מהדף. באנדרואיד הגובה הגלוי שהדפדפן מדווח קטן לפעמים מהאמיתי בכשורת הכתובת,
 * ולכן הפרש קטן כזה לא נחשב למקלדת, אחרת נשאר רווח מתחת לשדה.
 */
export const keyboardCovers = (page: number, visible: number, iphone: boolean) => page - visible > (iphone ? 1 : 100)
