import { titleOf } from './awards'
import { formatPoints, type GameState } from './rules'

export function LevelCard({ game }: { game: GameState }) {
  return (
    <div className="card">
      <div className="row">
        <strong>
          {titleOf(game.level)} · דרגה {game.level}
        </strong>
        <strong>{formatPoints(game.points)} נקודות</strong>
      </div>
      <span className="meter">
        <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
      </span>
      <small>
        עוד {formatPoints(game.levelSize - game.intoLevel)} נקודות לדרגה {game.level + 1}
      </small>
    </div>
  )
}
