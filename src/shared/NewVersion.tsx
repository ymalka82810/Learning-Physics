import { useEffect, useState } from 'react'
import { usePreview, usePreviewMark } from '../account/preview'
import { setSignRule } from '../questions/sign'
import { bundleOf } from './bundle'
import './newVersion.css'

const EVERY_MS = 10 * 60_000

/**
 * דף שנשאר פתוח בטלפון ממשיך להריץ את הגרסה הישנה. כשחוזרים אליו, ומדי פעם, בודקים מה פורסם,
 * ומציעים לרענן. לא מרעננים לבד, כדי לא למחוק תרגיל באמצע.
 */
export function NewVersion() {
  const [stale, setStale] = useState(false)
  const preview = usePreview()
  usePreviewMark(preview)
  setSignRule(preview)
  useEffect(() => {
    // בפיתוח אין קובץ כזה, ואין מה להשוות
    const mine = bundleOf(document.documentElement.innerHTML)
    if (!mine) return
    const check = () => {
      if (document.visibilityState !== 'visible') return
      fetch(location.pathname, { cache: 'no-store' })
        .then((response) => (response.ok ? response.text() : ''))
        .then((html) => {
          const now = bundleOf(html)
          if (now) setStale(now !== mine)
        })
        // בלי רשת פשוט בודקים שוב אחר כך
        .catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    const timer = window.setInterval(check, EVERY_MS)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.clearInterval(timer)
    }
  }, [])
  if (!stale || !preview) return null
  return (
    <div className="new-version" role="status">
      <span>יש גרסה חדשה של האתר.</span>
      <button type="button" className="button primary small" onClick={() => location.reload()}>
        לרענן
      </button>
      <button type="button" className="button quiet small" onClick={() => setStale(false)}>
        אחר כך
      </button>
    </div>
  )
}
