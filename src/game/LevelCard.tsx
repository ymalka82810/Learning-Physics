import { useFrictionOpen } from '../study/useStudyPlan'
import { RankTag } from './RankTag'
import { type GameState, pts } from './rules'

export function LevelCard({ game }: { game: GameState }) {
  const friction = useFrictionOpen()
  return (
    <div className="card level-card">
      <div className="level-top">
        <RankTag level={game.level} friction={friction} />
        <strong>{pts(game.points)}</strong>
      </div>
      <span className="meter">
        <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
      </span>
      <small>
        עוד {pts(game.levelSize - game.intoLevel)} לתגית הבאה
      </small>
    </div>
  )
}
