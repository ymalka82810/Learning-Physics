import { useEffect, useState } from 'react'
import { AnswerValue } from '../chain/ui'
import type { Answer } from '../chain/types'

const TIME = 600

/** תשובה שמחכה לחישוב שלה. כשהוא נגמר המספר רץ מאפס ועד אליה */
export function Landing({ answer, ready }: { answer: Answer; ready: boolean }) {
  const plain = !answer.words && !answer.marks
  const [part, setPart] = useState(ready ? 1 : 0)
  useEffect(() => {
    if (!ready) return setPart(0)
    if (part === 1) return
    if (!plain || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setPart(1)
    const start = performance.now()
    let frame = requestAnimationFrame(function run(now) {
      const at = Math.min(1, Math.max(0, now - start) / TIME)
      setPart(1 - (1 - at) ** 3)
      if (at < 1) frame = requestAnimationFrame(run)
    })
    return () => cancelAnimationFrame(frame)
  }, [ready])
  if (!ready) return <span className="run-wait" role="img" aria-label="מחשב">…</span>
  return <AnswerValue answer={part === 1 ? answer : { ...answer, value: answer.value * part }} />
}
