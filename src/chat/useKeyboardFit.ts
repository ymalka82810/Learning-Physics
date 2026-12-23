import { useLayoutEffect, useRef } from 'react'

/** מתאים את הגובה למקום שנשאר מעל המקלדת של הטלפון */
export function useKeyboardFit() {
  const ref = useRef<HTMLDivElement>(null)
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
