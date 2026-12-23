import { useEffect, useRef, useState } from 'react'
import { useFile } from './files'
import { showSeconds } from './text'

/** ההקלטה שמתנגנת עכשיו. הקלטה חדשה עוצרת אותה */
let playing: HTMLAudioElement | null = null

/** גל שהמשרעת שלו משתנה, כמו פעימות. זה ציור, ולא צורת הקול עצמה */
const WAVE = `M0 16${Array.from({ length: 100 }, (_, i) => {
  const x = (i + 1) * 1.6
  return `L${x.toFixed(1)} ${(16 - 12 * Math.sin(x / 2.1) * (0.35 + 0.65 * Math.abs(Math.sin(x / 19)))).toFixed(1)}`
}).join('')}`

/** נגן להודעה קולית. הקובץ יורד רק בלחיצה הראשונה. */
export function Voice({ path, seconds }: { path: string; seconds: number }) {
  const [wanted, setWanted] = useState(false)
  const { url, failed } = useFile(path, wanted)
  const audio = useRef<HTMLAudioElement>(null)
  const [on, setOn] = useState(false)
  const [at, setAt] = useState(0)
  const [broken, setBroken] = useState(false)

  function play() {
    if (playing !== audio.current) playing?.pause()
    playing = audio.current
    audio.current?.play().catch((e: unknown) => {
      // עצירה מהירה מבטלת את הניגון, וזה תקין
      if ((e as Error).name !== 'AbortError' && (e as Error).name !== 'NotAllowedError') setBroken(true)
    })
  }
  useEffect(() => {
    if (url) play()
  }, [url])
  useEffect(() => {
    const mine = audio.current
    return () => mine?.pause()
  }, [])

  // בהקלטת webm הדפדפן לא יודע את האורך, ולכן משתמשים באורך שנשמר
  const part = Math.min(1, at / seconds)
  return (
    <div className="voice">
      <button type="button" aria-label={on ? 'עצירה' : 'השמעה'} onClick={() => (!url ? setWanted(true) : on ? audio.current?.pause() : play())}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={on ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 4.5v15l12-7.5z'} />
        </svg>
      </button>
      {/* הזמן מתקדם משמאל לימין, כמו בציר t של גרף */}
      <div className="voice-wave" dir="ltr">
        <svg viewBox="0 0 160 32" preserveAspectRatio="none" aria-hidden="true">
          <path d={WAVE} />
          <path className="played" d={WAVE} style={{ clipPath: `inset(-4px ${100 - part * 100}% -4px 0)` }} />
        </svg>
        <input
          type="range"
          aria-label="מקום בהקלטה"
          min={0}
          max={seconds}
          step={0.1}
          value={Math.min(at, seconds)}
          disabled={!url}
          onChange={(e) => {
            const to = Number(e.target.value)
            setAt(to)
            if (audio.current) audio.current.currentTime = to
          }}
        />
      </div>
      <small>{broken || failed ? 'לא מתנגן' : wanted && !url ? 'רגע…' : showSeconds(on || at > 0 ? at : seconds)}</small>
      <audio
        ref={audio}
        src={url ?? undefined}
        onPlay={() => setOn(true)}
        onPause={() => setOn(false)}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        onEnded={() => {
          setOn(false)
          setAt(0)
        }}
      />
    </div>
  )
}
