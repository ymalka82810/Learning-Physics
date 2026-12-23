import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { tierImage, tierName, type Item, type Tier } from '../../content/items'
import { AppleShape, FILL_ORDER, rankOf } from '../story/Apples'
import './celebration.css'
import { confetti } from './confetti'
import { titleOf } from './awards'
import { formatPoints, rewardBetween, type GameState } from './rules'

/** מתי התפוח הראשון נוחת, וכמה זמן בין תפוח לתפוח, במילישניות */
const FIRST_APPLE = 450
const APPLE_GAP = 500

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** חגיגה על מסך מלא: תפוחים שנוחתים, נקודות שרצות, עליית רמה וסקין חדש. */
export function Celebration(props: {
  title: string
  before: GameState
  after: GameState
  stars?: { before: number; after: number; max: number }
  text?: string
  /** קונפטי גדול גם בלי רמה או סקין, למשל בסיום פרק */
  grand?: boolean
  /** הכפתורים של ההמשך */
  actions?: ReactNode
  closeLabel: string
  onClose: () => void
}) {
  const { title, before, after, stars, text, grand, actions, closeLabel, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const appleRow = useRef<HTMLDivElement>(null)
  const reward = rewardBetween(before, after)
  const fresh = stars ? stars.after - stars.before : 0
  const pointsAt = FIRST_APPLE + fresh * APPLE_GAP
  const bigAt = pointsAt + 1000
  const big = grand || reward.level !== null || reward.items.length > 0 || reward.upgrades.length > 0

  useEffect(() => {
    dialog.current?.showModal()
    if (calm()) return
    const party = confetti(canvas.current!)
    const timers: number[] = []
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
    for (let i = 0; i < fresh; i++)
      later(FIRST_APPLE + i * APPLE_GAP + 180, () => {
        const box = appleRow.current?.children[FILL_ORDER[stars!.before + i]!]?.getBoundingClientRect()
        if (box) party.burst(box.x + box.width / 2, box.y + box.height / 2, 35)
        navigator.vibrate?.(35)
      })
    if (stars?.after === stars?.max && fresh > 0) later(pointsAt + 100, () => party.burst(innerWidth / 2, innerHeight / 3, 120))
    if (big)
      later(bigAt, () => {
        party.burst(innerWidth * 0.2, innerHeight / 2, 70)
        party.burst(innerWidth * 0.8, innerHeight / 2, 70)
        navigator.vibrate?.([40, 60, 90])
      })
    return () => {
      timers.forEach(clearTimeout)
      party.stop()
    }
  }, [])

  const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties
  const from = reward.level === null ? before.intoLevel / before.levelSize : 0
  return (
    <dialog ref={dialog} className="party" aria-label={title} onClose={onClose}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="party-card">
        <h2 className="party-title">{title}</h2>
        {stars && (
          <>
            <div className="party-apples" ref={appleRow} aria-hidden="true">
              {Array.from({ length: stars.max }, (_, i) => {
                const rank = rankOf(i)
                const fresh = rank >= stars.before && rank < stars.after
                return (
                  <svg key={i} viewBox="-12 -14 24 25" style={fresh ? delay(FIRST_APPLE + (rank - stars.before) * APPLE_GAP) : undefined}>
                    {/* התבנית השקועה נשארת מתחת, והתפוח נופל לתוכה */}
                    {rank >= stars.before && <AppleShape place={i} full={false} />}
                    {rank < stars.after && <AppleShape place={i} full className={fresh ? 'new' : undefined} />}
                  </svg>
                )
              })}
            </div>
            <p className="sr">
              {stars.after} מתוך {stars.max} תפוחים
            </p>
          </>
        )}
        {text && <p>{text}</p>}
        {reward.points > 0 && (
          <p className="party-points">
            <CountUp to={reward.points} wait={pointsAt} /> נקודות
          </p>
        )}
        <span className="meter party-meter" style={{ ...delay(pointsAt), '--from': `${from * 100}%` } as CSSProperties}>
          <i style={{ width: `${(after.intoLevel / after.levelSize) * 100}%` }} />
        </span>
        {reward.level !== null && (
          <p className="party-level" style={delay(bigAt)}>
            עליתם לרמה <b>{reward.level}</b>
            {titleOf(reward.level) !== titleOf(before.level) && (
              <>
                <br />
                תואר חדש: <b>{titleOf(reward.level)}</b>
              </>
            )}
          </p>
        )}
        {reward.items.map((item) => (
          <NewSkin key={item.id} item={item} tier={after.tiers[item.id]!} style={delay(bigAt + 300)} />
        ))}
        {reward.upgrades.map(({ item, tier }) => (
          <NewSkin key={item.id} item={item} tier={tier} upgrade style={delay(bigAt + 300)} />
        ))}
        <div className="actions">
          {actions}
          <button className={actions ? 'button' : 'button primary'} onClick={() => dialog.current?.close()}>
            {closeLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}

function NewSkin({ item, tier, upgrade, style }: { item: Item; tier: Tier; upgrade?: boolean; style: CSSProperties }) {
  const first = Object.values(item.images ?? {})[0]
  const image = first && tierImage(first, tier)
  return (
    <div className="party-skin" style={style}>
      <div>{image && <img src={image} alt="" />}</div>
      <strong>{upgrade ? `${item.name} עלה לרמת ${tierName(tier)}` : `סקין חדש: ${item.name}`}</strong>
      <small>{upgrade ? 'כך הוא ייראה מעכשיו בשאלות.' : 'בוחרים אותו באזור שלי, והוא מופיע בשאלות.'}</small>
    </div>
  )
}

/** מספר שרץ מאפס עד הסכום. קוראי מסך מקבלים מיד את הסכום. */
function CountUp({ to, wait }: { to: number; wait: number }) {
  const [shown, setShown] = useState(() => (calm() ? to : 0))
  useEffect(() => {
    if (calm()) return
    let frame = 0
    const start = performance.now() + wait
    const tick = (now: number) => {
      const part = Math.min(1, Math.max(0, (now - start) / 900))
      setShown(Math.round(to * (1 - (1 - part) ** 3)))
      if (part < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, wait])
  return (
    <>
      <b aria-hidden="true" dir="ltr">+{formatPoints(shown)}</b>
      <span className="sr">{formatPoints(to)}</span>
    </>
  )
}
