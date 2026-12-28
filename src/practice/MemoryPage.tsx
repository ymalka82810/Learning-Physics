import { useState } from 'react'
import { useSession } from '../account/session'
import { gameState, memoryPoints, pts, rewardBetween, type Reward } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { Formula, TextWithUnits } from '../questions/Formula'
import { createRng } from '../questions/random'
import { errorText } from '../shared/errors'
import { Empty } from '../shared/Framed'
import { PageHead } from '../shared/PageHead'
import { said } from '../shared/notation'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { EMPTY } from './mastery'
import { afterBoard, deal, done, flip, LEVELS, MEMORY_KEY, pickPairs, pool, type Board, type Level } from './memory'
import { RewardNote } from './RewardNote'
import { saveProgress } from './save'
import './practice.css'
import './memory.css'

/** הלוח שבאמצע, כדי שמי שעבר להסבר של נוסחה יחזור לאותו לוח */
let kept: { uid: string; board: Board } | null = null

export function MemoryPage() {
  const { user, profile } = useSession()
  const plan = useStudyPlan()
  const [board, setBoard] = useState<Board | null>(() => (kept?.uid === user.uid ? kept.board : null))
  const [reward, setReward] = useState<Reward | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  if (plan === undefined) return <Loading />
  const day = dayOf()
  const saved = profile.progress[MEMORY_KEY] ?? EMPTY
  const playable = (level: Level) => pool(level, (id) => isStudied(plan, id, day))

  const keep = (next: Board | null) => {
    kept = next && { uid: user.uid, board: next }
    setBoard(next)
  }
  const start = (level: Level, mixups = saved.mixups) => {
    const rng = createRng(Math.floor(Math.random() * 2 ** 31))
    setReward(null)
    setSaveError(null)
    keep(deal(level, pickPairs(playable(level), mixups ?? {}, rng), rng))
  }
  const tap = (at: number) => {
    const next = flip(board!, at)
    keep(next)
    if (!done(next) || done(board!)) return
    const progress = afterBoard(saved, next)
    setReward(rewardBetween(gameState(profile.progress), gameState({ ...profile.progress, [MEMORY_KEY]: progress })))
    saveProgress(user.uid, MEMORY_KEY, progress).catch((e) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`))
  }

  const level = board && LEVELS.find((l) => l.id === board.level)!
  // ההסבר של הזוג האחרון שנמצא
  const last = board?.pairs.find((p) => p.slug === board.found.at(-1))

  return (
    <>
      <PageHead to="practice" place="תרגול" title="משחק זיכרון" />
      {playable('name').length < 2 ? (
        <Empty picture="atom">עוד לא נפתחו מספיק נוסחאות בכיתה.</Empty>
      ) : (
        <>
          <div className="memory-levels" role="group" aria-label="רמה">
            {LEVELS.map((l, i) => {
              const best = saved.memory?.[l.id]
              return (
                <button key={l.id} className="button small" aria-pressed={board?.level === l.id} disabled={playable(l.id).length < 2} onClick={() => start(l.id)}>
                  <strong>
                    {i + 1}. {l.title}
                  </strong>
                  {best !== undefined && <small>{pts(memoryPoints(l.id, best))}</small>}
                </button>
              )
            })}
          </div>
          {!board && <p className="muted memory-intro">בחרו רמה. הופכים שני קלפים ומחפשים זוג. אין שעון.</p>}
          {board && (
            <>
              <p className="muted memory-intro">
                {level!.hint}
                <br />
                זוגות: {board.found.length} מתוך {board.pairs.length}, טעויות: {board.mistakes}
              </p>
              <ul className="memory-board">
                {board.cards.map((card, at) => {
                  const found = board.found.includes(card.slug)
                  const shown = found || board.open.includes(at)
                  return (
                    <li key={at}>
                      <button
                        className="memory-card"
                        data-state={found ? 'found' : shown ? 'open' : 'closed'}
                        aria-label={shown ? undefined : `קלף ${at + 1}, סגור`}
                        onClick={() => tap(at)}
                      >
                        {!shown ? <span aria-hidden="true">?</span> : card.math ? <Formula math={card.value} /> : <span>{<TextWithUnits text={card.value} />}</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
              {done(board) ? (
                <section className="card memory-end" aria-live="polite">
                  <h2>כל הזוגות נמצאו</h2>
                  <p>
                    {board.mistakes === 0 ? 'בלי אף טעות.' : board.mistakes === 1 ? 'עם טעות אחת.' : `עם ${board.mistakes} טעויות.`}{' '}
                    {reward && reward.points === 0 && (saved.memory?.[board.level] !== undefined ? 'נקודות נוספות ניתנות רק כששוברים את השיא.' : '')}
                  </p>
                  {reward && reward.points > 0 && <RewardNote reward={reward} />}
                  {saveError && <p role="alert">{saveError}</p>}
                  <button className="button primary" onClick={() => start(board.level)}>
                    לוח חדש
                  </button>
                </section>
              ) : null}
              {last && (
                <p className="card memory-found" aria-live="polite">
                  <Formula math={last.formula} />
                  <span>{said(last.text)}</span>
                  <a href={`#/practice/formulas/${last.slug}`}>להסבר ולהדגמה</a>
                </p>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
