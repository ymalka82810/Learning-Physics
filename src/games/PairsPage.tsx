import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useSession } from '../account/session'
import { confetti } from '../game/confetti'
import { formatPoints, gameState, pts, rewardBetween, type Reward } from '../game/rules'
import { Doodle, type DoodleName } from '../nerdy/Doodle'
import { Loading } from '../nerdy/Loading'
import { EMPTY } from '../practice/mastery'
import { RewardNote } from '../practice/RewardNote'
import { saveProgress } from '../practice/save'
import { Formula, TextWithUnits } from '../questions/Formula'
import { createRng } from '../questions/random'
import { errorText } from '../shared/errors'
import { Empty, Framed } from '../shared/Framed'
import { PageHead } from '../shared/PageHead'
import { Tile, Tiles } from '../shared/Tiles'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { afterBoard, deal, done, isUnlocked, LEVELS, matchOf, MEMORY_KEY, MIXED, nextLevel, pick, pickPairs, pool, recordKey, topicsToPlay, type Board, type Card, type Level, type Topic } from './pairs'
import '../practice/practice.css'
import './pairs.css'

/** הלוח שבאמצע, כדי שמי שיצא מהמסך יחזור לאותו לוח */
let kept: { uid: string; board: Board } | null = null

/** כמה זמן הזוג האחרון מתנגש לפני שעוברים לסיכום, במילישניות */
const JOIN_MS = 1200
/** מתי שני הקלפים נפגשים, ומתי הם כבר נעלמו, במילישניות */
const HIT_MS = 430
const GONE_MS = 900
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const PICTURES: Record<string, DoodleName> = { math: 'incline', velocity: 'graph', fall: 'parabola', newton: 'block', circle: 'atom', [MIXED]: 'cards' }

/** בלי נושא: בוחרים לוח. עם נושא: משחקים. */
export function PairsPage({ topicId }: { topicId?: string }) {
  const { profile } = useSession()
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const day = dayOf()
  const open = (id: string) => isStudied(plan, id, day)
  const topics = topicsToPlay(open)
  const topic = topics.find((t) => t.id === topicId)
  if (topic) return <Game topic={topic} open={open} />
  // מי שחזר לרשימה סיים עם הסיכום, ומכאן מתחילים לוח חדש
  if (kept && done(kept.board)) kept = null
  const records = profile.progress[MEMORY_KEY]?.records
  return (
    <>
      <PageHead to="games" place="משחקים" title="מצאו את הזוג" />
      {topics.length === 0 ? (
        <Empty picture="cards">עוד לא נפתחו מספיק נוסחאות בכיתה.</Empty>
      ) : (
        <Tiles compact={2}>
          {topics.map((t) => {
            const level = nextLevel(t, records)
            return (
              <Tile key={t.id} href={`#/games/pairs/${t.id}`} name={t.title} picture={<Doodle name={PICTURES[t.id] ?? 'pendulum'} />}>
                {level ? `רמה ${t.levels.indexOf(level) + 1} מתוך ${t.levels.length}` : 'כל הרמות הושלמו'}
              </Tile>
            )
          })}
        </Tiles>
      )}
    </>
  )
}

function Game({ topic, open }: { topic: Topic; open: (subtopicId: string) => boolean }) {
  const { user, profile } = useSession()
  const saved = profile.progress[MEMORY_KEY] ?? EMPTY
  const records = saved.records ?? {}
  const fresh = (level: Level) => {
    const rng = createRng(Math.floor(Math.random() * 2 ** 31))
    return deal(level, pickPairs(pool(level, open, topic.id), saved.mixups ?? {}, rng), rng, topic.id)
  }
  const [board, setBoard] = useState<Board>(() => {
    if (kept?.uid === user.uid && kept.board.topic === topic.id) return kept.board
    // נשמר כבר עכשיו, כדי שמי שפותח הסבר לפני המשחק יחזור לאותם זוגות
    const first = fresh(nextLevel(topic, records) ?? topic.levels[0]!)
    kept = { uid: user.uid, board: first }
    return first
  })
  /** עולה בכל לוח חדש, כדי שהקלפים יחולקו מחדש */
  const [round, setRound] = useState(0)
  const [summary, setSummary] = useState(() => done(board))
  /** לפני לוח ברמה שעוד לא סיימו: קודם לומדים את הזוגות שיהיו בו */
  const [learning, setLearning] = useState(() => board.found.length === 0 && board.mistakes === 0 && records[recordKey(topic.id, board.level)] === undefined)
  /** מה שהיה לפני הלוח שנגמר: השיא הקודם, ומה הרווחתם */
  const [result, setResult] = useState<{ best: number | undefined; reward: Reward } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const keep = (next: Board) => {
    kept = { uid: user.uid, board: next }
    setBoard(next)
  }
  const start = (level: Level) => {
    keep(fresh(level))
    setRound(round + 1)
    setSummary(false)
    setLearning(records[recordKey(topic.id, level)] === undefined)
    setResult(null)
    setSaveError(null)
    window.scrollTo(0, 0)
  }
  const tap = (at: number) => {
    const next = pick(board, at)
    keep(next)
    if (!done(next) || done(board)) return
    const progress = afterBoard(saved, next)
    setResult({
      best: records[recordKey(topic.id, next.level)],
      reward: rewardBetween(gameState(profile.progress), gameState({ ...profile.progress, [MEMORY_KEY]: progress })),
    })
    saveProgress(user.uid, MEMORY_KEY, progress).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }
  const over = done(board)
  useEffect(() => {
    if (!over || summary) return
    const timer = window.setTimeout(() => {
      setSummary(true)
      window.scrollTo(0, 0)
    }, calm() ? 700 : JOIN_MS)
    return () => clearTimeout(timer)
  }, [over, summary])

  const best = records[recordKey(topic.id, board.level)]
  const following = topic.levels[topic.levels.indexOf(board.level) + 1]
  return (
    <>
      <PageHead to="games/pairs" place="מצאו את הזוג" note="מצאו את הזוג" title={topic.title} />
      <div className="pairs-levels" role="group" aria-label="רמה">
        {LEVELS.filter((l) => topic.levels.includes(l.id)).map((l, i) => {
          const unlocked = isUnlocked(topic, l.id, records)
          return (
            <button key={l.id} className="button small" aria-pressed={board.level === l.id} disabled={!unlocked} onClick={() => start(l.id)}>
              <strong>
                {i + 1}. {l.title}
              </strong>
              {!unlocked && <small>אחרי רמה {i}</small>}
            </button>
          )
        })}
      </div>
      {summary ? (
        <Summary board={board} result={result} saveError={saveError} next={following} onStart={start} />
      ) : learning ? (
        <Learn
          board={board}
          onReady={() => {
            setLearning(false)
            window.scrollTo(0, 0)
          }}
        />
      ) : (
        <>
          <dl className="pairs-score">
            <div>
              <dt>זוגות</dt>
              <dd key={board.found.length}>
                <bdi dir="ltr">
                  {board.found.length}/{board.pairs.length}
                </bdi>
              </dd>
            </div>
            <div>
              <dt>ניקוד</dt>
              <dd key={board.score}>{formatPoints(board.score)}</dd>
            </div>
            <div data-hot={board.streak > 1}>
              <dt>ברצף</dt>
              <dd key={board.streak}>{board.streak}</dd>
            </div>
            {best !== undefined && (
              <div>
                <dt>שיא</dt>
                <dd>{formatPoints(best)}</dd>
              </div>
            )}
          </dl>
          <Says board={board} />
          <Cards key={round} board={board} onTap={tap} />
        </>
      )}
    </>
  )
}

/** לפני הלוח: כל נוסחה ליד מה שמתאים לה, כדי שהמשחק יחזור על מה שכבר ראו ולא יהיה ניחוש */
function Learn({ board, onReady }: { board: Board; onReady: () => void }) {
  return (
    <Framed>
      <h2>קודם מכירים את הזוגות</h2>
      <p>קראו כל זוג, ואז מצאו אותם על הלוח. מה שלא ברור, פותחים ב״להסבר״.</p>
      <ul className="pairs-learned">
        {board.pairs.map((p) => (
          <li key={p.slug}>
            <Formula tidy math={p.formula} />
            <Face card={matchOf(board.level, p)} />
            <ToExplanation pair={p} />
          </li>
        ))}
      </ul>
      <div className="actions pairs-ready">
        <button className="button primary" onClick={onReady}>
          למשחק
        </button>
      </div>
    </Framed>
  )
}

const ToExplanation = ({ pair }: { pair: Board['pairs'][number] }) => (
  <a className="button small" href={`#/practice/formulas/${pair.slug}`} aria-label={`הסבר והדגמה: ${pair.title}`}>
    להסבר
  </a>
)

/** שורה אחת מעל הלוח, בגובה קבוע: מה עושים, ואחרי כל תור מה הנוסחה שנחשפה אומרת */
function Says({ board }: { board: Board }) {
  const { last } = board
  const level = LEVELS.find((l) => l.id === board.level)!
  // בפספוס מסבירים את הנוסחה שנבחרה
  const pair = board.pairs.find((p) => p.slug === last?.slug)
  return (
    <div className="pairs-says" data-kind={last?.kind} aria-live="polite">
      {!last ? (
        <>
          <span>{board.picked.length === 1 ? 'עכשיו קלף מהצבע השני.' : 'בוחרים קלף אחד מכל צבע.'}</span>
          <strong>{level.hint}</strong>
        </>
      ) : (
        pair && (
          <>
            <Formula tidy math={pair.formula} />
            <span>
              {last.kind === 'miss' && 'לא זוג. הנוסחה הזאת: '}
              <TextWithUnits text={pair.text} />
            </span>
          </>
        )
      )}
    </div>
  )
}

function Cards({ board, onTap }: { board: Board; onTap: (at: number) => void }) {
  const list = useRef<HTMLUListElement>(null)
  const gain = useRef<HTMLSpanElement>(null)
  const bang = useRef<HTMLSpanElement>(null)
  const found = board.found.length
  const before = useRef(found)

  // שני הקלפים של הזוג מתנגשים זה בזה ונעלמים. המקום שלהם נשאר ריק, כדי ששאר הקלפים לא יזוזו
  useLayoutEffect(() => {
    if (found <= before.current) return
    before.current = found
    navigator.vibrate?.(35)
    const area = list.current!
    const buttons = [...area.querySelectorAll<HTMLElement>('.pairs-card')]
    const two = board.cards.flatMap((card, i) => (card.slug === board.found.at(-1) ? [buttons[i]!] : []))
    // מקום בתוך הלוח, בלי השפעה של לחיצה או של תנועה אחרת
    const places = two.map((el) => {
      const cell = el.parentElement!
      return { x: cell.offsetLeft + cell.offsetWidth / 2, y: cell.offsetTop + cell.offsetHeight / 2, w: cell.offsetWidth, h: cell.offsetHeight }
    })
    const [a, b] = places as [(typeof places)[0], (typeof places)[0]]
    const x = Math.min(area.offsetWidth - a.w, Math.max(a.w, (a.x + b.x) / 2))
    const y = (a.y + b.y) / 2
    const still = calm()
    const label = gain.current!
    label.style.left = `${x}px`
    label.style.top = `${y - a.h / 2}px`
    label.animate(
      still
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [
            { opacity: 0, translate: '-50% 0', scale: 0.5 },
            { opacity: 1, translate: '-50% -60%', scale: 1.25, offset: 0.25 },
            { opacity: 1, translate: '-50% -70%', scale: 1, offset: 0.75 },
            { opacity: 0, translate: '-50% -140%', scale: 1 },
          ],
      { duration: 900, delay: still ? 0 : HIT_MS, fill: 'backwards', easing: 'ease-out' },
    )
    // visibility: הקלף שנמצא מוסתר בעיצוב, ונראה רק עד שהתנועה נגמרת
    const seen = 'visible' as const
    if (still) {
      two.forEach((el) => el.animate([{ visibility: seen, opacity: 1 }, { visibility: seen, opacity: 0 }], { duration: 500 }))
      return
    }
    const flash = bang.current!
    flash.style.left = `${x}px`
    flash.style.top = `${y}px`
    flash.animate(
      [
        { opacity: 1, scale: 0.2, rotate: '0deg' },
        { opacity: 1, scale: 1.1, rotate: '12deg', offset: 0.4 },
        { opacity: 0, scale: 1.6, rotate: '20deg' },
      ],
      { duration: 450, delay: HIT_MS, easing: 'ease-out' },
    )
    two.forEach((el, i) => {
      const mine = places[i]!
      const other = places[1 - i]!
      // כל קלף נשאר בצד שלו
      const side = mine.x === other.x ? (i === 0 ? 1 : -1) : mine.x > other.x ? 1 : -1
      const to = `${x + (side * mine.w) / 2 - mine.x}px ${y - mine.y}px`
      const near = `${x + side * (mine.w / 2 + 18) - mine.x}px ${y - mine.y}px`
      const tilt = `${side * 14}deg`
      el.animate(
        [
          { visibility: seen, translate: '0 0', scale: '1 1', rotate: '0deg', opacity: 1, zIndex: 3, easing: 'ease-in-out' },
          { visibility: seen, translate: near, scale: '1.06 1.06', rotate: '0deg', opacity: 1, zIndex: 3, offset: 0.35, easing: 'ease-in' },
          { visibility: seen, translate: to, scale: '1.06 1.06', rotate: '0deg', opacity: 1, zIndex: 3, offset: HIT_MS / GONE_MS },
          { visibility: seen, translate: to, scale: '0.8 1.14', rotate: '0deg', opacity: 1, zIndex: 3, offset: 0.62, easing: 'ease-out' },
          { visibility: seen, translate: to, scale: '0.1 0.1', rotate: tilt, opacity: 0, zIndex: 3 },
        ],
        { duration: GONE_MS },
      )
    })
  }, [found])

  return (
    <div className="pairs-area">
      <ul className="pairs-board" ref={list}>
        {board.cards.map((card, at) => {
          const isFound = board.found.includes(card.slug)
          const picked = board.picked.includes(at)
          return (
            <li key={at} style={{ '--i': at } as CSSProperties}>
              <button
                className="pairs-card"
                data-side={card.side}
                data-state={isFound ? 'found' : picked ? 'picked' : 'free'}
                data-miss={picked && board.picked.length === 2}
                aria-pressed={picked}
                disabled={isFound}
                onClick={() => onTap(at)}
              >
                <span className="pairs-front" ref={fit}>
                  <Face card={card} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <span className="pairs-bang" ref={bang} aria-hidden="true" />
      <span className="pairs-gain" ref={gain} aria-hidden="true">
        <bdi dir="ltr">+{board.last?.gain ?? 0}</bdi>
      </span>
    </div>
  )
}

/** מקטין נוסחה שהשורה הארוכה שלה רחבה מהקלף, כדי שתיכנס שלמה */
function fit(front: HTMLElement | null) {
  const formula = front?.querySelector<HTMLElement>(':scope > .formula')
  if (!front || !formula) return
  const measure = () => {
    formula.style.removeProperty('--fit')
    const { paddingLeft, paddingRight } = getComputedStyle(front)
    const room = front.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)
    const widest = Math.max(...[...formula.querySelectorAll<HTMLElement>('.line')].map((line) => line.offsetWidth))
    if (widest > room) formula.style.setProperty('--fit', String(Math.floor((room / widest) * 100) / 100))
  }
  const watch = new ResizeObserver(measure)
  watch.observe(front)
  // הגופן יכול להיטען אחרי הקלפים
  void document.fonts.ready.then(measure)
  return () => watch.disconnect()
}

const Face = ({ card }: { card: Pick<Card, 'math' | 'value'> }) => (card.math ? <Formula tidy math={card.value} /> : <span><TextWithUnits text={card.value} /></span>)

/** אחרי הלוח: הניקוד, וכל הנוסחאות שהיו בו עם מה שהן אומרות */
function Summary({ board, result, saveError, next, onStart }: { board: Board; result: { best: number | undefined; reward: Reward } | null; saveError: string | null; next?: Level; onStart: (level: Level) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const record = result !== null && board.score > (result.best ?? 0)
  useEffect(() => {
    if (!record || calm()) return
    const party = confetti(canvas.current!)
    const timer = window.setTimeout(() => {
      party.burst(innerWidth * 0.25, innerHeight * 0.4, 60)
      party.burst(innerWidth * 0.75, innerHeight * 0.4, 60)
    }, 150)
    return () => {
      clearTimeout(timer)
      party.stop()
    }
  }, [])
  // קודם מה שהתבלבלו בו
  const pairs = [...board.pairs].sort((a, b) => (board.missed[b.slug] ?? 0) - (board.missed[a.slug] ?? 0))
  return (
    <Framed>
      <canvas className="pairs-confetti" ref={canvas} aria-hidden="true" />
      <section className="card pairs-end" aria-live="polite">
        <h2>{record && result.best !== undefined ? 'שיא חדש!' : 'כל הזוגות נמצאו!'}</h2>
        <p className="pairs-total">{pts(board.score)}</p>
        <p>
          {board.mistakes === 0 ? 'בלי אף טעות.' : board.mistakes === 1 ? 'עם טעות אחת.' : `עם ${board.mistakes} טעויות.`}
          {result && !record && ` השיא שלכם: ${pts(result.best!)}. נקודות נוספות מקבלים כששוברים אותו.`}
        </p>
        {/* הנקודות כבר כתובות למעלה. כאן רק דרגה או סקין */}
        {result && (result.reward.level || result.reward.items.length > 0 || result.reward.upgrades.length > 0) && <RewardNote reward={result.reward} />}
        {saveError && <p role="alert">{saveError}</p>}
        <div className="actions">
          {next && (
            <button className="button primary" onClick={() => onStart(next)}>
              לרמה הבאה: {LEVELS.find((l) => l.id === next)!.title}
            </button>
          )}
          <button className={next ? 'button' : 'button primary'} onClick={() => onStart(board.level)}>
            לוח חדש
          </button>
        </div>
      </section>
      <h2>הנוסחאות שהיו בלוח</h2>
      <ul className="pairs-learned">
        {pairs.map((p) => (
          <li key={p.slug} data-missed={!!board.missed[p.slug]}>
            <Formula tidy math={p.formula} />
            <span>
              {board.missed[p.slug] && <small>כאן התבלבלתם</small>}
              <TextWithUnits text={p.text} />
            </span>
            <ToExplanation pair={p} />
          </li>
        ))}
      </ul>
    </Framed>
  )
}
