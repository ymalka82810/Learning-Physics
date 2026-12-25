import { useRef, useState, type ReactNode } from 'react'
import { filmFor, trueFilm } from '../../../content/clips'
import { showAnswer } from '../../questions/engine'
import type { Question } from '../../questions/types'
import type { Scene } from '../scene'
import type { Skins } from '../vehicles'
import type { Film } from './film'
import { FilmScreen, type From } from './FilmScreen'

/**
 * הסרטון של שאלה: show פותח אותו אחרי תשובה, ו־screen הוא מה שמציגים.
 * figure הוא העטיפה של הציור הקטן, שממנו הסרטון גדל.
 */
export function useFilm(skins: Skins) {
  const figure = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState<{ film: Film; from: From; title: string; correct: boolean; id: number } | null>(null)

  function reveal(film: Film, title: string, correct: boolean) {
    // המקלדת נסגרת, כדי שהסרטון יקבל את כל המסך
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    setOpen({ film, from: figure.current?.getBoundingClientRect() ?? null, title, correct, id: Date.now() })
  }

  /** hidden: עוד יש תשובות שלא נמצאו, ולכן הסרטון לא כותב מספרים שהתלמיד לא ענה */
  function show(question: Question, given: number, correct: boolean, hidden: boolean, said?: string) {
    const film = filmFor(question, given, correct, hidden || !correct)
    if (!film) return
    const chosen = question.choices?.find((c) => c.value === given)?.label ?? showAnswer(given)
    reveal(film, `עניתם: ${said ?? `${chosen} ${question.unit}`}`, correct)
  }

  /** האירוע עצמו, אחרי שאלה שאין בה מספר להציג */
  const showScene = (scene: Scene, correct: boolean, title: string) => reveal(trueFilm(scene, correct), title, correct)

  const screen: ReactNode = open && <FilmScreen key={open.id} film={open.film} from={open.from} title={open.title} correct={open.correct} skins={skins} onClose={() => setOpen(null)} />
  return { figure, show, showScene, play: reveal, screen }
}
