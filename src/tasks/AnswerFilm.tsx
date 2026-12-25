import { useMemo } from 'react'
import { filmFor } from '../../content/clips'
import { chainShot } from '../../content/clips/chain'
import { groundIn, withGround } from '../engine/ground'
import { makeFilm, type Film } from '../engine/film/film'
import { useFilm } from '../engine/film/useFilm'
import { withG } from '../physics/dynamics'
import { isClose } from '../questions/engine'
import type { Question } from '../questions/types'
import type { ChainItem } from './chain/types'
import { liveScene } from './chain/scene'
import { useMySkins } from './chain/ui'
import { chainOf, slotLabel, type Slot } from './slots'
import { questionOf, type Item } from './tasks'

/*
 * הסרטון שאחרי ההגשה של מטלה או מבחן: מה קורה לפי מה שעניתם.
 * מוצג רק במקום שבו כבר מותר לראות את התשובות, כי רואים בו גם מה קורה באמת.
 */

/** הסרטון של שדה אחד, או null כשאין לו מה להראות */
export function slotFilm(items: Item[], at: number, slot: Slot, value: number): Film | null {
  const item = items[at]
  if (!item) return null
  const correct = isClose(value, slot.value)
  const chain = chainOf(items, at)
  if (!chain) {
    const question = questionOf(item)
    return question && withG(item.kind === 'site' ? item.g : undefined, () => filmFor(question, value, correct, false))
  }
  const solved = chain.solved[chain.index]!
  const answer = solved.answers.find((a) => a.key === slot.key)
  if (!answer || answer.words || answer.marks || solved.past) return null
  return withG(chain.g, () => {
    const shotOf = chainShot(chain.start, chain.solved.slice(0, chain.index + 1), slot.key, chain.g)
    const scene = liveScene(chain.start, (item as ChainItem).step, solved, chain.g)
    if (!shotOf || !scene) return null
    const ground = groundIn(chain.start.story ?? '')
    const choice = slot.choices?.some((c) => c.label.length > 14)
    if (choice) return null
    return makeFilm({ scene: ground ? withGround(scene, ground) : scene, shotOf, given: value, answer: slot.value, correct, bare: false })
  })
}

const LABEL = 'לראות מה קורה לפי התשובה שלכם'

/** כפתור שפותח סרטון. make נבנה פעם אחת, וכשאין סרטון אין כפתור */
export function FilmButton({ make, title, correct }: { make: () => Film | null; title: string; correct: boolean }) {
  const skins = useMySkins()
  const { figure, play, screen } = useFilm(skins)
  const film = useMemo(make, [title])
  if (!film) return null
  return (
    <div ref={figure}>
      <button type="button" className="button small" onClick={() => play(film, title, correct)}>
        {LABEL}
      </button>
      {screen}
    </div>
  )
}

export function SlotFilm({ items, at, slot, value }: { items: Item[]; at: number; slot: Slot; value: number }) {
  return <FilmButton make={() => slotFilm(items, at, slot, value)} title={`עניתם: ${slotLabel(slot, value)}`} correct={isClose(value, slot.value)} />
}

/** בהכנה למבחן, שם השאלה כבר בנויה */
export const questionFilm = (question: Question, value: number, correct: boolean, g: number | undefined) => withG(g, () => filmFor(question, value, correct, false))
