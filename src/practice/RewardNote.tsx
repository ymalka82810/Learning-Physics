import { formatPoints, type Reward } from '../game/rules'

export function RewardNote({ reward }: { reward: Reward }) {
  return (
    <a className="notice" href="#/me">
      הצלחה!{reward.points > 0 && ` קיבלת ${formatPoints(reward.points)} נקודות.`}
      {reward.level && ` עלית לרמה ${reward.level}.`}
      {reward.items.map((i) => ` קיבלת סקין חדש: ${i.name}.`)}
      {reward.upgrades.map((u) => ` ${u.item.name} עלה לדרגה ${u.tier}.`)}
    </a>
  )
}
