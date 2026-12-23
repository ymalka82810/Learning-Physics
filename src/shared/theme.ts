import { useState } from 'react'

/** auto הוא כהה כשהמכשיר כהה, וצהוב בשאר הזמן */
export type Theme = 'yellow' | 'light' | 'dark' | 'auto'

/** הבחירה נשמרת במכשיר ולא בחשבון, כי טלפון ומחשב יכולים להיות שונים. index.html קורא אותה לפני הציור הראשון. */
const KEY = 'theme'
const deviceDark = window.matchMedia('(prefers-color-scheme: dark)')

function readTheme(): Theme {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'dark' || saved === 'auto' ? saved : 'yellow'
}

function applyTheme() {
  const choice = readTheme()
  const dark = choice === 'dark' || (choice === 'auto' && deviceDark.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : choice === 'light' ? 'light' : 'yellow'
  // גם הפס של הדפדפן מעל האתר מקבל את צבע הרקע
  const background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
}

/** מפעיל את הצבעים, ועוקב אחרי המכשיר כל עוד לא בחרו אחרת. */
export function startTheme() {
  applyTheme()
  deviceDark.addEventListener('change', applyTheme)
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState(readTheme)
  return [
    theme,
    (next) => {
      localStorage.setItem(KEY, next)
      applyTheme()
      setTheme(next)
    },
  ]
}
