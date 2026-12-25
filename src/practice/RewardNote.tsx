import { tierName } from '../../content/items'
import { formatPoints, type Reward } from '../game/rules'

export function RewardNote({ reward }: { reward: Reward }) {
  return (
    <a className="notice" href="#/me">
      הצלחה!{reward.points > 0 && ` קיבלת ${formatPoints(reward.points)} נקודות.`}
      {reward.level && ` עלית לדרגה ${reward.level}.`}
      {reward.items.map((i) => ` קיבלת סקין חדש: ${i.name}.`)}
      {reward.upgrades.map((u) => ` ${u.item.name} עלה לרמת ${tierName(u.tier)}.`)}
    </a>
  )
}
