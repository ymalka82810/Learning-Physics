import { useEffect, useState, type CSSProperties } from 'react'
import { playUpgrade, wakeSound } from '../me/sound'
import { frameOf, titleOf } from './awards'
import { RankTag } from './RankTag'
import './rank-up.css'

/** אורך האנימציה של art/render_rankup.py */
export const RANK_UP_MS = 3000

/**
 * דרגה חדשה: התגית הישנה רועדת, מתלבנת, משנה צורה וצומחים ממנה הקישוטים (אנימציה מבלנדר),
 * ובסוף מתקררת לתגית החדשה. מסביבה: הבזק, גל הלם וקרני אור.
 */
export function RankUp({ from, to, friction, at }: { from: number; to: number; friction: boolean; at: number }) {
  const [step, setStep] = useState<'old' | 'grow' | 'done'>('old')
  const [film, setFilm] = useState<string | null>(null)
  useEffect(() => {
    // כתובת חדשה לכל הצגה, כדי שהאנימציה תתחיל מההתחלה
    let url: string | null = null
    let gone = false
    const loaded = fetch(`${import.meta.env.BASE_URL}ranks/up/${frameOf(to)}.webp`)
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (blob && !gone) setFilm((url = URL.createObjectURL(blob)))
      })
      .catch(() => {})
    const timers: number[] = []
    const start = async () => {
      // בלי אנימציה (רשת, או מי שביקש פחות תנועה) עוברים ישר לתגית החדשה
      await Promise.race([loaded, new Promise((done) => timers.push(window.setTimeout(done, 2000)))])
      if (gone) return
      if (!url || matchMedia('(prefers-reduced-motion: reduce)').matches) return setStep('done')
      setStep('grow')
      wakeSound()
      playUpgrade(RANK_UP_MS / 2000)
      navigator.vibrate?.([20, 80, 20, 70, 30, 60, 30, 50, 40, 40, 50, 30, 60, 20, 70, 20, 250])
      timers.push(window.setTimeout(() => setStep('done'), RANK_UP_MS))
    }
    timers.push(window.setTimeout(start, at))
    return () => {
      gone = true
      timers.forEach(clearTimeout)
      if (url) URL.revokeObjectURL(url)
    }
  }, [])
  return (
    <div className="rank-up" data-step={step} style={{ '--up': `${RANK_UP_MS}ms` } as CSSProperties}>
      <i className="rays" aria-hidden="true" />
      <i className="ring" aria-hidden="true" />
      <div className="stage">
        <span className="old" aria-hidden={step === 'done'}>
          <RankTag level={from} friction={friction} />
        </span>
        {step !== 'old' && film && <img className="film" src={film} alt="" />}
        <span className="new" aria-hidden={step !== 'done'}>
          <RankTag level={to} friction={friction} />
        </span>
      </div>
      <strong>{step === 'done' ? titleOf(to) : ' '}</strong>
    </div>
  )
}
