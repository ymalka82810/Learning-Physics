import { useEffect } from 'react'
import { hiddenAchievements, MEDAL_ART, achievements } from '../../content/achievements'
import { allCards } from '../../content/scientists'
import { chapters } from '../../content/story'
import { WORLD_KEY } from '../../content/worlds'
import { useSession } from '../account/session'
import { ownsCard, ownedTrophy } from '../game/awards'
import { medalOf } from '../game/feats'

const kept: HTMLImageElement[] = []
const seen = new Set<string>()

export function load(path: string) {
  if (seen.has(path)) return
  seen.add(path)
  const image = new Image()
  image.src = path
  // התמונה נשמרת ומפוענחת מראש, כדי שתופיע יחד עם המסך
  image.decode().catch(() => seen.delete(path))
  kept.push(image)
}

/** הציורים של אוסף הגביעים, הקלפים וההישגים נטענים ברקע, זמן קצר אחרי הכניסה לאתר */
export function usePreloadAwards() {
  const { progress, awards } = useSession().profile
  useEffect(() => {
    const timer = setTimeout(() => {
      for (const [i, chapter] of chapters.entries()) load(`awards/still/trophy-${chapter.land}${ownedTrophy(progress, awards, i) === 'gold' ? '-gold' : ''}.webp`)
      load(`awards/still/world-${WORLD_KEY}.webp`)
      load('awards/card-back.webp')
      load('awards/gift.webp')
      for (const card of allCards) if (ownsCard(progress, awards, card)) load(`awards/card-${card.art}.webp`)
      for (const { id } of achievements) load(`awards/medal-${id}-${MEDAL_ART[(medalOf(awards, id) || 1) - 1]}.webp`)
      for (const id of ['secret', ...hiddenAchievements.map((a) => a.id)]) load(`awards/medal-${id}.webp`)
    }, 1500)
    return () => clearTimeout(timer)
  }, [progress, awards])
}
