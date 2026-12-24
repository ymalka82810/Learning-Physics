import { SceneView } from '../engine/SceneView'
import { Formula } from '../questions/Formula'
import { headOf, numberOf } from './parts'
import { TaskImage } from './TaskImage'
import { questionOf, type Item } from './tasks'

/** מעל סעיף המשך: הפתיח של השאלה, עם הנתונים, התמונה והגרף שלה */
export function PartContext({ items, at }: { items: Item[]; at: number }) {
  const head = headOf(items, at)
  const question = head === at ? null : questionOf(items[head]!)
  if (!question) return null
  return (
    <aside className="part-context">
      <strong>שאלה {numberOf(items, at)}</strong>
      <p>{question.text}</p>
      {question.math && (
        <p className="math given" dir="ltr">
          {question.math.map((math) => (
            <Formula key={math} math={math} />
          ))}
        </p>
      )}
      {question.image && <TaskImage id={question.image} />}
      {question.scene && <SceneView scene={question.scene} revealed skins={{}} stopped="" />}
    </aside>
  )
}
