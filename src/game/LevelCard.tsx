import { formatPoints, type GameState } from './rules'

export function LevelCard({ game }: { game: GameState }) {
  return (
    <div className="card">
      <div className="row">
        <strong>רמה {game.level}</strong>
        <strong>{formatPoints(game.points)} נקודות</strong>
      </div>
      <span className="meter">
        <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
      </span>
      <small>
        עוד {formatPoints(game.levelSize - game.intoLevel)} נקודות לרמה {game.level + 1}
      </small>
    </div>
  )
}
