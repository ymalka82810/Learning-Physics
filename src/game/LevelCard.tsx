import { useSession } from '../account/session'
import { knowsFriction } from './awards'
import { RankTag } from './RankTag'
import { type GameState, pts } from './rules'

export function LevelCard({ game }: { game: GameState }) {
  const { profile } = useSession()
  return (
    <div className="card">
      <RankTag level={game.level} friction={knowsFriction(profile.progress)} />
      <div className="row">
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
