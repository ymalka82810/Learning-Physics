import { useSession } from '../account/session'
import { SceneView } from '../engine/SceneView'
import { activeSkins } from '../game/rules'
import { Formula } from '../questions/Formula'
import { GraphView } from './GraphForm'
import { headOf, numberOf, stemOf } from './parts'
import { TaskImage } from './TaskImage'
import { questionOf, type Item, type Stem } from './tasks'

/** הפתיח: הסיפור, התמונה והגרף */
export function StemView({ stem }: { stem: Stem }) {
  return (
    <>
      {stem.text && <p>{stem.text}</p>}
      {stem.image && <TaskImage id={stem.image} />}
      {stem.graph && <GraphView graph={stem.graph} />}
    </>
  )
}

/** מעל כל סעיף: הפתיח של השאלה. במטלות מלפני שהיה פתיח, מעל סעיפי ההמשך מוצגת השאלה הראשונה */
export function PartContext({ items, at }: { items: Item[]; at: number }) {
  const { profile } = useSession()
  const head = headOf(items, at)
  const stem = stemOf(items, at)
  const question = stem || head === at ? null : questionOf(items[head]!)
  if (!stem && !question) return null
  return (
    <aside className="part-context">
      <strong>שאלה {numberOf(items, at)}</strong>
      {stem && <StemView stem={stem} />}
      {question && (
        <>
          <p>{question.text}</p>
          {question.math && (
            <p className="math given" dir="ltr">
              {question.math.map((math) => (
                <Formula key={math} math={math} />
              ))}
            </p>
          )}
          {question.image && <TaskImage id={question.image} />}
          {question.scene && <SceneView scene={question.scene} revealed skins={profile ? activeSkins(profile) : {}} />}
        </>
      )}
    </aside>
  )
}
