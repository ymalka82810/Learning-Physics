import { useFilming } from '../engine/film/filming'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { tierImage, tierName, type Item, type Tier } from '../../content/items'
import { Morph, MORPH_MS } from '../me/Morph'
import { playUpgrade, wakeSound } from '../me/sound'
import { useSession } from '../account/session'
import type { Difficulty } from '../questions/types'
import { Apple, AppleShape, FILL_ORDER, rankOf } from '../story/Apples'
import { APPLE_THRESHOLDS } from '../story/story'
import './celebration.css'
import { confetti } from './confetti'
import { RankUp } from './RankUp'
import { useFrictionOpen } from '../study/useStudyPlan'
import { frameOf } from './awards'
import { RankTag } from './RankTag'
import { formatPoints, rewardBetween, sectionPoints, withBoost, type GameState } from './rules'

/** מתי התפוח הראשון נוחת, וכמה זמן בין תפוח לתפוח, במילישניות */
const FIRST_APPLE = 450
const APPLE_GAP = 500

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * חגיגה על מסך מלא: תפוחים שנוחתים, נקודות שרצות וסקין שעלה רמה. אחרי שלב (stage) הפס הוא של השלב בלבד,
 * ועליית רמה מקבלת מסך משלה אחרי ״להמשיך״.
 */
export function Celebration(props: Parameters<typeof Party>[0]) {
  // סרטון התשובה קודם, והחגיגה אחריו
  return useFilming() ? null : <Party {...props} />
}

function Party(props: {
  title: string
  before: GameState
  after: GameState
  stars?: { before: number; after: number; max: number }
  /** השלב שעליו החגיגה: הקושי שלו, והחלק מנקודותיו שהושג לפני ואחרי, בין 0 ל־1 */
  stage?: { difficulty: Difficulty; before: number; after: number }
  text?: string
  /** קונפטי גדול גם בלי רמה או סקין, למשל בסיום פרק */
  grand?: boolean
  /** שלב בסיפור: התפוחים שלו נספרים למטע של הכיתה */
  story?: boolean
  /** הכפתורים של ההמשך */
  actions?: ReactNode
  closeLabel: string
  onClose: () => void
}) {
  const { title, before, after, stars, stage, text, grand, story, actions, closeLabel, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const appleRow = useRef<HTMLDivElement>(null)
  const { profile, role } = useSession()
  const friction = useFrictionOpen()
  const { skins } = profile
  const inClass = !!profile.classId && !role
  const reward = rewardBetween(before, after)
  // עם השדרוגים מגביעי הפרקים. מי שכבר ביהלום לא מקבל הודעה על רמה שלא משנה כלום
  const upgrades = reward.upgrades
    .map(({ item, tier }) => ({ item, tier: withBoost(skins, item.id, tier), was: withBoost(skins, item.id, before.tiers[item.id] ?? 1) }))
    .filter(({ tier, was }) => tier > was)
  const fresh = stars ? stars.after - stars.before : 0
  const pointsAt = FIRST_APPLE + fresh * APPLE_GAP
  // אחרי שלב, עליית הרמה מחכה למסך שני
  const [levelScreen, setLevelScreen] = useState(false)
  const levelWaits = !!stage && reward.level !== null && !levelScreen
  const bigAt = pointsAt + 1000
  const big = grand || (!stage && reward.level !== null) || reward.items.length > 0 || upgrades.length > 0
  const gained = stage ? sectionPoints(stage.difficulty, stage.after) - sectionPoints(stage.difficulty, stage.before) : reward.points

  useEffect(() => dialog.current?.showModal(), [])

  useEffect(() => {
    if (calm()) return
    const party = confetti(canvas.current!)
    const timers: number[] = []
    const later = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms))
    const sides = () => {
      party.burst(innerWidth * 0.2, innerHeight / 2, 70)
      party.burst(innerWidth * 0.8, innerHeight / 2, 70)
      navigator.vibrate?.([40, 60, 90])
    }
    const stop = () => {
      timers.forEach(clearTimeout)
      party.stop()
    }
    if (levelScreen) {
      later(250, sides)
      return stop
    }
    for (let i = 0; i < fresh; i++)
      later(FIRST_APPLE + i * APPLE_GAP + 180, () => {
        const box = appleRow.current?.children[FILL_ORDER[stars!.before + i]!]?.getBoundingClientRect()
        if (box) party.burst(box.x + box.width / 2, box.y + box.height / 2, 35)
        navigator.vibrate?.(35)
      })
    if (stars?.after === stars?.max && fresh > 0) later(pointsAt + 100, () => party.burst(innerWidth / 2, innerHeight / 3, 120))
    if (big) later(bigAt, sides)
    return stop
  }, [levelScreen])

  const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties
  const from = reward.level === null ? before.intoLevel / before.levelSize : 0
  const levelMeter = (wait: number) => (
    <span className="meter party-meter" style={{ ...delay(wait), '--from': `${from * 100}%` } as CSSProperties}>
      <i style={{ width: `${(after.intoLevel / after.levelSize) * 100}%` }} />
    </span>
  )
  const levelNews = (wait: number) =>
    reward.level !== null && (
      <p className="party-level" style={delay(wait)}>
        {frameOf(reward.level) !== frameOf(before.level) ? 'תגית חדשה ומסגרת חדשה' : 'התגית שלכם מחומר חדש'}
        {frameOf(reward.level) !== frameOf(before.level) ? (
          <RankUp from={before.level} to={reward.level} friction={friction} at={wait + 700} />
        ) : (
          <NewTag from={before.level} to={reward.level} friction={friction} at={wait + 700} />
        )}
      </p>
    )
  const buttons = (
    <div className="actions">
      {actions}
      <button className={actions ? 'button' : 'button primary'} onClick={() => dialog.current?.close()}>
        {closeLabel}
      </button>
    </div>
  )
  return (
    <dialog
      ref={dialog}
      className="party"
      aria-label={title}
      onClose={onClose}
      // מקש Escape לא מדלג על מסך הרמה
      onCancel={(e) => {
        if (!levelWaits) return
        e.preventDefault()
        setLevelScreen(true)
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {levelScreen ? (
        <div className="party-card" key="level">
          <h2 className="party-title">{reward.level !== null && frameOf(reward.level) === frameOf(before.level) ? 'רמה חדשה!' : 'דרגה חדשה!'}</h2>
          {levelNews(0)}
          {levelMeter(500)}
          {buttons}
        </div>
      ) : (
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
          {story && inClass && fresh > 0 && <p className="party-grove">{fresh === 1 ? 'הוספתם תפוח אחד' : `הוספתם ${fresh} תפוחים`} למטע</p>}
          {text && <p>{text}</p>}
          {gained > 0 && (
            <p className="party-points">
              <bdi dir="ltr">
                <CountUp to={gained} wait={pointsAt} /> pts
              </bdi>
            </p>
          )}
          {stage ? <StageMeter stage={stage} style={delay(pointsAt)} /> : levelMeter(pointsAt)}
          {!stage && levelNews(bigAt)}
          {upgrades.map(({ item, tier, was }) => (
            <Upgrade key={item.id} item={item} tier={tier} was={was} at={bigAt + 300} style={delay(bigAt + 300)} />
          ))}
          {levelWaits ? (
            <div className="actions">
              <button className="button primary" onClick={() => setLevelScreen(true)}>
                להמשיך
              </button>
            </div>
          ) : (
            buttons
          )}
        </div>
      )}
    </dialog>
  )
}

/** רמה חדשה באותה דרגה: התגית הישנה עומדת, והחדשה (חומר חדש) עולה עליה, עם רטט וצליל כמו בכל שדרוג */
function NewTag({ from, to, friction, at }: { from: number; to: number; friction: boolean; at: number }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      wakeSound()
      playUpgrade(MORPH_MS / 1000)
      navigator.vibrate?.([30, 90, 30, 90, 40, 70, 50, 60, 70, 50, 90])
    }, at)
    return () => clearTimeout(timer)
  }, [])
  return <Morph from={<RankTag level={from} friction={friction} />} to={<RankTag level={to} friction={friction} />} run delay={at} />
}

/** פס הנקודות של השלב, ועליו כל תפוח במקום שבו מקבלים אותו */
function StageMeter({ stage, style }: { stage: { difficulty: Difficulty; before: number; after: number }; style: CSSProperties }) {
  const { difficulty, before, after } = stage
  const total = sectionPoints(difficulty, 1)
  const points = sectionPoints(difficulty, after)
  return (
    <>
      <p className="party-stage-total">
        בשלב הזה: <b dir="ltr">{formatPoints(points)}</b> מתוך <b dir="ltr">{formatPoints(total)} pts</b>
      </p>
      <div className="party-stage">
        <span className="meter party-meter" style={{ ...style, '--from': `${before * 100}%` } as CSSProperties}>
          <i style={{ width: `${after * 100}%` }} />
        </span>
        {APPLE_THRESHOLDS[difficulty].map((needed, rank) => (
          <span className="party-mark" key={needed} style={{ insetInlineStart: `${needed * 100}%` }}>
            <Apple place={FILL_ORDER[rank]} full={after >= needed - 1e-9} />
            <small dir="ltr">{formatPoints(sectionPoints(difficulty, needed))}</small>
          </span>
        ))}
      </div>
    </>
  )
}

/** סקין שעלה רמה: הצבע החדש משתלט על הישן. סקין חדש מקבל מתנה משלו (src/me/NewAward.tsx) */
function Upgrade({ item, tier, was, at, style }: { item: Item; tier: Tier; was: Tier; at: number; style: CSSProperties }) {
  const first = Object.values(item.images ?? {})[0]
  useEffect(() => {
    const timer = window.setTimeout(() => {
      wakeSound()
      playUpgrade(MORPH_MS / 1000)
      navigator.vibrate?.([30, 90, 30, 90, 40, 70, 50, 60, 70, 50, 90])
    }, at + 500)
    return () => clearTimeout(timer)
  }, [])
  return (
    <div className="party-skin" style={style}>
      <div>{first && <Morph from={<img src={tierImage(first, was)} alt="" />} to={<img src={tierImage(first, tier)} alt="" />} run delay={at + 500} />}</div>
      <strong>
        {item.name} עלה לרמת {tierName(tier)}
      </strong>
      <small>כך הוא ייראה מעכשיו בשאלות.</small>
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
