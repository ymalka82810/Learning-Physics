import { useEffect, useRef, useState } from 'react'
import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { CARDS, earnedAwards, newAwards } from '../game/awards'
import '../game/celebration.css'
import { confetti } from '../game/confetti'
import { CardView, TrophyArt } from './Award'

const storageKey = (uid: string) => `awards-seen:${uid}`

function readSeen(uid: string): string[] | null {
  try {
    const seen = JSON.parse(localStorage.getItem(storageKey(uid)) ?? 'null') as string[] | null
    return Array.isArray(seen) ? seen : null
  } catch {
    return null
  }
}

/**
 * טקס קבלה על גביע או קלף חדש, מכל מקום שבו הושג. מחכה עד שחלון החגיגה נסגר.
 * בפעם הראשונה במכשיר רק רושמים את מה שכבר יש, בלי טקס.
 */
export function NewAward() {
  const session = useSession()
  const { uid } = session.user
  const earned = earnedAwards(session.profile.progress).join(' ')
  const [queue, setQueue] = useState<string[]>([])
  const [free, setFree] = useState(false)

  useEffect(() => {
    const now = earned ? earned.split(' ') : []
    const seen = readSeen(uid)
    if (seen) {
      const fresh = newAwards(seen, now)
      if (fresh.length) setQueue((old) => [...old, ...fresh.filter((key) => !old.includes(key))])
    }
    localStorage.setItem(storageKey(uid), JSON.stringify([...new Set([...(seen ?? []), ...now])]))
  }, [uid, earned])

  const waiting = queue.length > 0 && !free
  useEffect(() => {
    if (!waiting) return
    let timer = 0
    // קצת אחרי שאין שום חלון פתוח, כדי לא לקפוץ לפני החגיגה של השלב
    const check = () => {
      clearTimeout(timer)
      if (!document.querySelector('dialog[open]')) timer = window.setTimeout(() => setFree(true), 700)
    }
    const watch = new MutationObserver(check)
    watch.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
    check()
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [waiting])

  const [key] = queue
  if (!free || !key) return null
  return (
    <Ceremony
      key={key}
      award={key}
      onClose={() => {
        setQueue((old) => old.slice(1))
        setFree(false)
      }}
    />
  )
}

function Ceremony({ award, onClose }: { award: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [kind, id, level] = award.split(':')
  const card = kind === 'card' ? CARDS.find((c) => c.skillId === id) : undefined
  const gold = level === 'gold'

  useEffect(() => {
    dialog.current?.showModal()
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const party = confetti(canvas.current!)
    // כשהסיבוב נעצר
    const timer = window.setTimeout(() => {
      party.burst(innerWidth * 0.2, innerHeight / 2, 70)
      party.burst(innerWidth * 0.8, innerHeight / 2, 70)
      navigator.vibrate?.([40, 60, 90])
    }, 1300)
    return () => {
      clearTimeout(timer)
      party.stop()
    }
  }, [])

  const title = card ? 'קלף חדש!' : gold ? 'גביע זהב!' : 'גביע חדש!'
  return (
    <dialog ref={dialog} className="party new-award" aria-label={title} onClose={onClose}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="party-card">
        <h2 className="party-title">{title}</h2>
        <div className="award-stage">
          {card ? <CardView card={card} delay={250} /> : <TrophyArt chapter={Number(id)} trophy={gold ? 'gold' : 'done'} delay={250} />}
        </div>
        {!card && <p>{chapters[Number(id)]!.title}</p>}
        <div className="actions">
          <a className="button" href="#/me/awards" onClick={() => dialog.current?.close()}>
            לאוסף שלי
          </a>
          <button className="button primary" onClick={() => dialog.current?.close()}>
            להמשיך
          </button>
        </div>
      </div>
    </dialog>
  )
}
