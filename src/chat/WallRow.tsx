import { useSession } from '../account/session'
import { isStudent } from '../game/card'
import { MenuRow } from '../me/Rows'
import { useWall, WALLS } from './wall'

/** שורה שפותחת את עמוד הרקעים, בהגדרות ובעמוד ההודעות */
export function WallRow() {
  const { profile, role } = useSession()
  const [wall] = useWall(profile.awards)
  const used = isStudent(role, profile) ? wall : 'physics'
  return <MenuRow href="#/me/wall" icon="wall" name="רקע לצ׳אט" value={WALLS.find((w) => w.id === used)!.name} />
}
