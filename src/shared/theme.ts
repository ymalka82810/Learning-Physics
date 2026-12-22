import { useState } from 'react'

export type Theme = 'auto' | 'light' | 'yellow' | 'dark'
/** המרקם של הרקע */
export type Paper = 'grid' | 'lines' | 'dots' | 'plain'
const PAPER_KEY = 'paper'
const PAPERS: readonly Paper[] = ['grid', 'lines', 'dots', 'plain']

/** הבחירה נשמרת במכשיר ולא בחשבון, כי טלפון ומחשב יכולים להיות שונים. index.html קורא אותה לפני הציור הראשון. */
const KEY = 'theme'
const deviceDark = window.matchMedia('(prefers-color-scheme: dark)')

function readTheme(): Theme {
  const saved = localStorage.getItem(KEY)
  return saved === 'light' || saved === 'yellow' || saved === 'dark' ? saved : 'auto'
}

function readPaper(): Paper {
  const saved = localStorage.getItem(PAPER_KEY)
  return PAPERS.find((p) => p === saved) ?? 'grid'
}

function applyTheme() {
  const choice = readTheme()
  const dark = choice === 'dark' || (choice === 'auto' && deviceDark.matches)
  document.documentElement.dataset.theme = choice === 'yellow' ? 'yellow' : dark ? 'dark' : 'light'
  document.documentElement.dataset.paper = readPaper()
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

export function usePaper(): [Paper, (paper: Paper) => void] {
  const [paper, setPaper] = useState(readPaper)
  return [
    paper,
    (next) => {
      localStorage.setItem(PAPER_KEY, next)
      applyTheme()
      setPaper(next)
    },
  ]
}
