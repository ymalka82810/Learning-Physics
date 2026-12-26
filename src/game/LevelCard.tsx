import { useSession } from '../account/session'
import { knowsFriction } from './awards'
import { RankTag } from './RankTag'
import { formatPoints, type GameState } from './rules'

export function LevelCard({ game }: { game: GameState }) {
  const { profile } = useSession()
  return (
    <div className="card">
      <RankTag level={game.level} friction={knowsFriction(profile.progress)} />
      <div className="row">
        <strong>
          דרגה {game.level}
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
