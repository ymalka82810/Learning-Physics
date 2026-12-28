import { useEffect } from 'react'
import { useSessionState } from './session'

/**
 * שינוי חדש שעוד לא אושר מוצג רק למנהלי האתר (יוחאי והשותף). כשיוחאי מאשר לפתוח לכולם,
 * מסירים את הבדיקה מהמקומות שקוראים לזה.
 */
export function usePreview() {
  const session = useSessionState()
  return session.status === 'in' && session.owner
}

/** לשינויים שהם רק עיצוב: מסמן את הדף, וב־CSS פונים אל :root[data-preview] */
export function usePreviewMark(preview: boolean) {
  useEffect(() => void document.documentElement.toggleAttribute('data-preview', preview), [preview])
}
