import type { ReactNode } from 'react'

/** כתובות http ו־https הופכות לקישורים. נקודה או פסיק בסוף לא שייכים לכתובת. */
export function splitLinks(text: string): { text: string; link: boolean }[] {
  return text
    .split(/(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]])/)
    .map((part, i) => ({ text: part, link: i % 2 === 1 }))
    .filter((part) => part.text !== '')
}

export const withLinks = (text: string): ReactNode =>
  splitLinks(text).map((part, i) =>
    part.link ? (
      <a key={i} href={part.text} target="_blank" rel="noopener noreferrer" dir="ltr">
        {part.text}
      </a>
    ) : (
      part.text
    ),
  )

export const showSeconds = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
