import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Formula } from '../../questions/Formula'
import './entrance.css'
import { scenes } from './scenes'
import { LENGTH } from './sketch'

/** הכניסה לשלב: דף מחברת עם השם, סצנה קצרה של הנושא והנוסחה שלו. בסוף הדף מתהפך והשלב מתחתיו. */
export function Entrance(props: { number: number; title: string; chapter: string; subtopicId: string; onEnd: () => void }) {
  const { number, title, chapter, subtopicId, onEnd } = props
  const { formula, draw } = scenes[subtopicId]!
  const dialog = useRef<HTMLDialogElement>(null)
  const [time, setTime] = useState(0)
  const [turning, setTurning] = useState(false)

  useEffect(() => dialog.current?.showModal(), [])
  useEffect(() => {
    if (turning) return
    let start: number | undefined
    let frame = requestAnimationFrame(function tick(now) {
      start ??= now
      const seconds = (now - start) / 1000
      setTime(Math.min(seconds, LENGTH))
      if (seconds < LENGTH) frame = requestAnimationFrame(tick)
      else setTurning(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [turning])

  return (
    <dialog
      ref={dialog}
      className="entrance"
      data-turning={turning}
      aria-label={`שלב ${number}: ${title}`}
      onClick={() => setTurning(true)}
      onCancel={(e) => {
        e.preventDefault()
        setTurning(true)
      }}
      onAnimationEnd={(e) => {
        if (e.target === dialog.current) dialog.current?.close()
      }}
      onClose={onEnd}
    >
      <p className="entrance-chapter">{chapter}</p>
      <span className="entrance-stamp">
        שלב <b>{number}</b>
      </span>
      <h2 className="entrance-title">{title}</h2>
      <svg className="entrance-scene" viewBox="0 0 320 200" direction="ltr" aria-hidden="true">
        {draw(time)}
      </svg>
      <p className="entrance-formula" dir="ltr" aria-hidden="true">
        <span style={{ '--letters': formula.length } as CSSProperties}><Formula math={formula} /></span>
      </p>
      <button className="button quiet">דילוג</button>
    </dialog>
  )
}
