import { titleOf } from '../game/awards'
import { tierName } from '../../content/items'
import { type Reward, pts } from '../game/rules'

export function RewardNote({ reward }: { reward: Reward }) {
  return (
    <a className="notice" href="#/me">
      הצלחה!{reward.points > 0 && ` קיבלת ${pts(reward.points)}.`}
      {reward.level && ` עלית ל${titleOf(reward.level)}.`}
      {reward.items.map((i) => ` קיבלת סקין חדש: ${i.name}.`)}
      {reward.upgrades.map((u) => ` ${u.item.name} עלה לרמת ${tierName(u.tier)}.`)}
    </a>
  )
}
