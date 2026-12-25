/* מי שרוצה לפתוח מתנה (קופסה באוסף) מבקש, ו־NewAward הוא היחיד שמציג את חלון הפתיחה */
let listener: ((award: string) => void) | null = null

export const openGift = (award: string) => listener?.(award)

export function onOpenGift(listen: (award: string) => void) {
  listener = listen
  return () => {
    if (listener === listen) listener = null
  }
}
