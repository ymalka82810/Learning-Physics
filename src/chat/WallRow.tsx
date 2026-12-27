import { Icon } from '../me/Rows'
import { Picker } from '../play/Picker'
import { hasApples, useWall, type Wall } from './wall'

const WALLS: { value: Wall; name: string }[] = [
  { value: 'physics', name: 'פיזיקה' },
  { value: 'apples', name: 'תפוחים' },
]

/** שורה בהגדרות. מופיעה רק למי שיש לו יותר מרקע אחד */
export function WallRow({ awards }: { awards?: Record<string, boolean> }) {
  const [wall, setWall] = useWall(awards)
  if (!hasApples(awards)) return null
  return (
    <li className="menu-pick">
      <Icon name="theme" />
      <span className="menu-name">רקע לצ׳אט הכיתה</span>
      <Picker bare label="רקע לצ׳אט הכיתה" value={wall} options={WALLS} onChange={setWall} />
    </li>
  )
}
