import { SceneView } from '../engine/SceneView'
import { Formula } from '../questions/Formula'
import { SectionView } from './chain/ChainScreens'
import { StoryView } from './chain/ui'
import { numberOf } from './parts'
import { StemView } from './PartContext'
import { chainOf } from './slots'
import { TaskImage } from './TaskImage'
import { labelOf, questionOf, type Item } from './tasks'

/** שאלה כמו שהיא במטלה, עם התשובה. למורה בלבד */
export function ItemText({ items, at, label, bare }: { items: Item[]; at: number; /** במקום מספר השאלה */ label?: string; /** בלי הפתיח, כשהוא כבר מוצג מעל */ bare?: boolean }) {
  const item = items[at]!
  const stem = !bare && item.kind === 'own' ? item.stem : undefined
  const number = label ?? `${numberOf(items, at)}.`
  if (item.kind === 'chain') {
    const chain = chainOf(items, at)
    return (
      <div className="item-text">
        {number && <b className="number">{number}</b>}
        {!bare && item.start && chain && <StoryView start={item.start} g={chain.g} steps={chain.steps} />}
        <SectionView items={items} at={at} />
      </div>
    )
  }
  const question = questionOf(item)
  if (!question) return <span>{number} שאלה שהוסרה מהאתר</span>
  return (
    <div className="item-text">
      {stem && <StemView stem={stem} />}
      <span>
        {number} {question.text}
      </span>
      {question.image && <TaskImage id={question.image} />}
      {item.kind === 'own' && question.scene && <SceneView scene={question.scene} revealed skins={{}} />}
      {question.math && (
        <span className="givens" dir="ltr">
          {question.math.map((math) => (
            <Formula key={math} math={math} />
          ))}
        </span>
      )}
      {question.choices ? (
        <small>
          אמריקאית:{' '}
          {question.choices.map((c, i) => (
            <span key={c.value}>
              {i > 0 && ', '}
              {c.value === question.answer ? <b>{c.label} ✓</b> : c.label}
            </span>
          ))}
        </small>
      ) : (
        <small>התשובה: {labelOf(question, question.answer)}</small>
      )}
    </div>
  )
}
