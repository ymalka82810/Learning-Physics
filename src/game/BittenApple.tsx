import { useEffect, useState } from 'react'
import art from '../../content/bite-apple.json'
import { formatPoints } from './rules'

const URL = `grove/bite.webp?v=${art.version}`

type Look = 'loading' | 'ready' | 'blocked'

let loaded: Promise<Look> | undefined

/** סינון רשת שחוסם תמונה מחזיר במקומה נקודה אחת, ואז מציגים מספר ומילה */
const load = () =>
  (loaded ??= new Promise<Look>((done) => {
    const image = new Image()
    image.onload = () => done(image.naturalWidth === art.atlasWidth ? 'ready' : 'blocked')
    image.onerror = () => {
      loaded = undefined
      done('blocked')
    }
    image.src = URL
  }))

/** החתיכות שמרכיבות את המספר: איפה כל אחת על התפוח, ומאיפה היא בתמונה (art/render_bite.py) */
export function bitesOf(count: number) {
  const digits = String(Math.max(0, Math.round(count)))
  const row = art.lengths[String(digits.length) as keyof typeof art.lengths]
  if (!row) return null
  return [...digits].map((digit, i) => {
    const left = row.edges[i]!
    return { x: left, y: row.top, width: row.edges[i + 1]! - left, height: row.height, fromX: Number(digit) * row.span + row.starts[i]!, fromY: row.atlas }
  })
}

/** תפוח אדום שמספר התפוחים נגוס בתוכו */
export function BittenApple({ count }: { count: number }) {
  const [look, setLook] = useState<Look>('loading')
  useEffect(() => {
    void load().then(setLook)
  }, [])
  const bites = bitesOf(count)
  if (!bites || look === 'blocked') return <b>{formatPoints(count)} תפוחים</b>
  const atlas = <image href={URL} width={art.atlasWidth} height={art.atlasHeight} />
  return (
    <svg className="bitten" data-loading={look === 'loading' || undefined} viewBox={`0 0 ${art.width} ${art.height}`} role="img" aria-label={`${formatPoints(count)} תפוחים`}>
      {look === 'ready' && (
        <>
          <svg width={art.width} height={art.height} viewBox={`0 0 ${art.width} ${art.height}`}>
            {atlas}
          </svg>
          {bites.map((b, i) => (
            <svg key={i} x={b.x} y={b.y} width={b.width} height={b.height} viewBox={`${b.fromX} ${b.fromY} ${b.width} ${b.height}`}>
              {atlas}
            </svg>
          ))}
        </>
      )}
    </svg>
  )
}
