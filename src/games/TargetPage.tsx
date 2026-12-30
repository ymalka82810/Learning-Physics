import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../account/session'
import { CalcButton } from '../calculator/CalcButton'
import { confetti } from '../game/confetti'
import { activeSkins, formatPoints, gameState, pts, rewardBetween, type Reward } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { G } from '../physics/dynamics'
import { NumberField } from '../play/NumberField'
import { EMPTY } from '../practice/mastery'
import { RewardNote } from '../practice/RewardNote'
import { saveProgress } from '../practice/save'
import { formatNumber, parseAnswer } from '../questions/engine'
import { Formula, TextWithUnits } from '../questions/Formula'
import { createRng, newSeed } from '../questions/random'
import { errorText } from '../shared/errors'
import { Empty, Framed } from '../shared/Framed'
import { PageHead } from '../shared/PageHead'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import {
  afterGame, askOf, isOver, isUnlocked, LEARN, levelOf, levelsToPlay, newGame, nextLevel, PASS, passed, scoreOf, shotPoints, solutionOf,
  symbolOf, TARGET_KEY, THROWS, throwBall, unitOf, whyMissed, type Game, type LevelId, type Round, type Shot,
} from './target'
import { TargetScene } from './TargetScene'
import '../practice/practice.css'
import '../practice/question.css'
import { Say } from '../tasks/chain/ui'
import './pairs.css'
import './target.css'

/** המשחק שבאמצע, כדי שמי שיצא להסבר יחזור לאותה זריקה */
let kept: { uid: string; game: Game } | null = null

export function TargetPage() {
  const plan = useStudyPlan()
  if (plan === undefined) return <Loading />
  const day = dayOf()
  const levels = levelsToPlay((id) => isStudied(plan, id, day))
  return (
    <>
      <PageHead to="games" place="משחקים" title="פגיעה במטרה" />
      {levels.length === 0 ? <Empty picture="parabola">המשחק ייפתח כשתלמדו בכיתה זריקה אופקית.</Empty> : <Play levels={levels} />}
    </>
  )
}

function Play({ levels }: { levels: LevelId[] }) {
  const { user, profile } = useSession()
  const saved = profile.progress[TARGET_KEY] ?? EMPTY
  const records = saved.records ?? {}
  const skins = useMemo(() => activeSkins(profile), [profile])
  const fresh = (level: LevelId) => newGame(level, records[level] === undefined, createRng(newSeed()))
  const [game, setGame] = useState<Game>(() => {
    if (kept?.uid === user.uid && kept.game.g === G && !isOver(kept.game) && levels.includes(kept.game.level)) return kept.game
    const first = fresh(nextLevel(levels, records) ?? levels.at(-1)!)
    kept = { uid: user.uid, game: first }
    return first
  })
  /** איזו זריקה על המסך. היא נשארת גם אחרי שזרקו, עד שממשיכים */
  const [at, setAt] = useState(game.shots.length)
  const [landed, setLanded] = useState(false)
  const [result, setResult] = useState<{ best: number | undefined; reward: Reward } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const top = useRef<HTMLDivElement>(null)

  const keep = (next: Game) => {
    kept = { uid: user.uid, game: next }
    setGame(next)
  }
  const show = (index: number) => {
    setAt(index)
    setLanded(false)
    window.scrollTo(0, 0)
  }
  const start = (level: LevelId) => {
    keep(fresh(level))
    setResult(null)
    setSaveError(null)
    show(0)
  }
  const shootNow = (value: number) => {
    const next = throwBall(game, value)
    keep(next)
    top.current?.scrollIntoView({ block: 'start' })
    if (!isOver(next)) return
    const progress = afterGame(saved, next)
    setResult({
      best: records[next.level],
      reward: rewardBetween(gameState(profile.progress), gameState({ ...profile.progress, [TARGET_KEY]: progress })),
    })
    saveProgress(user.uid, TARGET_KEY, progress).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  const round = game.rounds[at]
  const shot = game.shots[at] ?? null
  const trial = game.trial && at === 0
  // הניקוד עולה רק אחרי שהכדור נחת, כדי לא לגלות את התוצאה
  const score = scoreOf(landed || !shot ? game : { ...game, shots: game.shots.slice(0, at) })
  const best = result ? result.best : records[game.level]
  return (
    <>
      <div className="pairs-levels target-levels" role="group" aria-label="רמה">
        {levels.map((id, i) => {
          const unlocked = isUnlocked(levels, id, records)
          return (
            <button key={id} className="button small" aria-pressed={game.level === id} disabled={!unlocked || (shot !== null && !landed)} onClick={() => start(id)}>
              <strong>
                {i + 1}.&nbsp;{levelOf(id).title}
              </strong>
              {!unlocked && <small>אחרי רמה {i}</small>}
            </button>
          )
        })}
      </div>
      {!round ? (
        <Summary game={game} levels={levels} result={result} saveError={saveError} onStart={start} />
      ) : (
        <div className="target" ref={top}>
          <dl className="pairs-score">
            <div>
              <dt>זריקה</dt>
              <dd key={at}>{trial ? 'ניסיון' : <bdi dir="ltr">{at + (game.trial ? 0 : 1)}/{THROWS}</bdi>}</dd>
            </div>
            <div>
              <dt>ניקוד</dt>
              <dd key={score}>{formatPoints(score)}</dd>
            </div>
            {best !== undefined && (
              <div>
                <dt>שיא</dt>
                <dd>{formatPoints(best)}</dd>
              </div>
            )}
          </dl>
          {trial && !shot && <p className="target-trial">הזריקה הראשונה היא ניסיון, ולא נספרת. אפשר לזרוק לפי תחושה ולראות מה קורה.</p>}
          <p className="ask">
            <Say text={askOf(round)} />
          </p>
          <TargetScene key={`${game.level}-${at}`} round={round} shot={shot} skins={skins} onLanded={() => setLanded(true)} />
          {!shot && <Aim key={at} round={round} onThrow={shootNow} />}
          <div aria-live="polite">
            {shot && landed && <Landed round={round} shot={shot} trial={trial} last={isOver(game)} onNext={() => show(at + 1)} />}
          </div>
        </div>
      )}
    </>
  )
}

function Aim({ round, onThrow }: { round: Round; onThrow: (value: number) => void }) {
  const [raw, setRaw] = useState('')
  const [wrong, setWrong] = useState(false)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const value = parseAnswer(raw)
        if (value === null || value <= 0) return setWrong(true)
        onThrow(value)
      }}
    >
      <div className="answer target-answer">
        <label htmlFor="target-value">
          <Formula math={`${symbolOf(round)} =`} />
          <span className="sr">{round.level === 'height' ? 'גובה הזריקה' : 'מהירות הזריקה'}</span>
        </label>
        <NumberField
          id="target-value"
          done="אישור"
          value={raw}
          onChange={(text) => {
            setRaw(text)
            setWrong(false)
          }}
        />
        <span>
          <TextWithUnits text={unitOf(round)} />
        </span>
        <CalcButton onCopy={setRaw} />
      </div>
      {wrong && <p role="alert">צריך לכתוב מספר גדול מאפס.</p>}
      <div className="actions">
        <button type="submit" className="button primary">
          לזרוק
        </button>
        <a className="button" href={`#/practice/formulas/${LEARN[round.level]}`}>
          להסבר
        </a>
      </div>
    </form>
  )
}

/** מה קרה בזריקה, ולמה */
function Landed({ round, shot, trial, last, onNext }: { round: Round; shot: Shot; trial: boolean; last: boolean; onNext: () => void }) {
  const miss = shot.landing - shot.target
  const why = whyMissed(round, shot)
  const gain = shotPoints(round.level, shot.share)
  return (
    <section className="card target-landed">
      <h2>{shot.share === 1 ? 'בול במרכז!' : shot.share ? 'פגיעה!' : 'החטאה'}</h2>
      <p>
        <Say
          text={
            shot.share === 1
              ? 'הכדור נחת במרכז המטרה.'
              : `הכדור נחת \u2066${formatNumber(Math.abs(miss))} m\u2069 ${miss < 0 ? 'לפני' : 'אחרי'} מרכז המטרה.`
          }
        />{' '}
        {trial ? 'זה היה ניסיון, ומכאן סופרים.' : gain > 0 && `קיבלתם ${pts(gain)}.`}
      </p>
      {why && <p className="feedback hint">{why}</p>}
      <h3>איך מחשבים</h3>
      <ol className="target-steps">
        {solutionOf(round).map((step) => (
          <li key={step.math}>
            {step.text}
            <Formula tidy math={step.math} />
          </li>
        ))}
      </ol>
      <div className="actions">
        <button className="button primary" onClick={onNext}>
          {last ? 'לסיכום' : 'לזריקה הבאה'}
        </button>
      </div>
    </section>
  )
}

function Summary({ game, levels, result, saveError, onStart }: { game: Game; levels: LevelId[]; result: { best: number | undefined; reward: Reward } | null; saveError: string | null; onStart: (level: LevelId) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const score = scoreOf(game)
  const full = levelOf(game.level).points
  const best = result?.best
  const record = score > (best ?? 0)
  const done = passed(game.level, Math.max(score, best ?? 0))
  const next = done ? levels[levels.indexOf(game.level) + 1] : undefined
  useEffect(() => {
    if (!record || !done || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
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
  const shots = game.shots.slice(game.trial ? 1 : 0)
  const hits = shots.filter((s) => s.share > 0).length
  return (
    <Framed>
      <canvas className="pairs-confetti" ref={canvas} aria-hidden="true" />
      <section className="card pairs-end" aria-live="polite">
        <h2>{!done ? 'כמעט!' : record && best !== undefined ? 'שיא חדש!' : 'עברתם את הרמה!'}</h2>
        <p className="pairs-total">{pts(score)}</p>
        <p>
          פגעתם {hits === 1 ? 'פעם אחת' : `${hits} פעמים`} מתוך {THROWS}.
          {!done && ` כדי לעבור את הרמה צריך ${pts(full * PASS)}.`}
          {best !== undefined && !record && score < full && ` השיא שלכם: ${pts(best)}. נקודות נוספות מקבלים כששוברים אותו.`}
        </p>
        {/* הנקודות כבר כתובות למעלה. כאן רק דרגה או סקין */}
        {result && (result.reward.level || result.reward.items.length > 0 || result.reward.upgrades.length > 0) && <RewardNote reward={result.reward} />}
        {saveError && <p role="alert">{saveError}</p>}
        <div className="actions">
          {next && (
            <button className="button primary" onClick={() => onStart(next)}>
              לרמה הבאה: {levelOf(next).title}
            </button>
          )}
          <button className={next ? 'button' : 'button primary'} onClick={() => onStart(game.level)}>
            לשחק שוב, במספרים חדשים
          </button>
        </div>
      </section>
    </Framed>
  )
}
