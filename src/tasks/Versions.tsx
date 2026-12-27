import { useState } from 'react'
import { Num } from './chain/ui'
import { toNumber } from './chain/StartForm'
import { ItemText } from './ItemText'
import { groupsOf, isPart, numberOf } from './parts'
import { chainProblem } from './slots'
import type { Item } from './tasks'
import { numbersOf, setNumber, versionNote, type Num as Number_ } from './makeVersions'
import { FoldArrow } from '../shared/FoldArrow'

export const versionName = (n: number) => (n === 0 ? 'גרסה 1: המספרים שלכם' : `גרסה ${n + 1}`)
export const brokenVersion = (list: Item[][]) => list.findIndex((items) => items.some((_, i) => chainProblem(items, i)))

/** כל הגרסאות הנוספות, עם התשובות. כל מספר אפשר לשנות */
export function Versions({ items, list, onChange, onRedraw }: { items: Item[]; list: Item[][]; /** בלעדיהם: לקריאה בלבד, אחרי השליחה */ onChange?: (list: Item[][]) => void; onRedraw?: () => void }) {
  const notes = !onChange ? [] : groupsOf(items).flatMap((group) => {
    const note = versionNote(items, group, list)
    return note ? [`שאלה ${numberOf(items.slice(0, group[0]! + 1), group[0]!)}: ${note}`] : []
  })
  return (
    <>
      {notes.map((note) => (
        <p key={note} className="feedback hint">
          {note}
        </p>
      ))}
      {onRedraw && (
        <button type="button" className="button small" onClick={onRedraw}>
          להגריל מספרים אחרים לכל הגרסאות
        </button>
      )}
      {list.map((version, n) => (
        <Version key={n} name={versionName(n + 1)} items={version} onChange={onChange && ((next) => onChange(list.map((old, j) => (j === n ? next : old))))} />
      ))}
    </>
  )
}

function Version({ name, items, onChange }: { name: string; items: Item[]; onChange?: (items: Item[]) => void }) {
  const bad = items.some((_, i) => chainProblem(items, i))
  return (
    <details className="chapter-fold version" open={bad || undefined} data-bad={bad || undefined}>
      <summary className="row">
        <strong>{name}</strong>
        <small>{bad ? 'יש סעיף שלא אפשרי' : 'השאלות והתשובות'}</small>
        <FoldArrow />
      </summary>
      <div className="extras">
        <ol className="list">
          {items.map((_, i) => (
            <li key={i} className="topic" data-part={isPart(items, i) || undefined}>
              <ItemText items={items} at={i} />
            </li>
          ))}
        </ol>
        {onChange && (
          <details>
            <summary>לשנות מספרים בגרסה הזאת<FoldArrow /></summary>
            <Numbers items={items} onChange={onChange} />
          </details>
        )}
      </div>
    </details>
  )
}

function Numbers({ items, onChange }: { items: Item[]; onChange: (items: Item[]) => void }) {
  /** מה שמקלידים, עד שזה מספר */
  const [typed, setTyped] = useState<Record<string, string>>({})
  const id = (x: Number_) => `${x.at}/${x.path}/${x.key}`
  return groupsOf(items).flatMap((group) =>
    numbersOf(items, group).map((x) => (
      <Num
        key={id(x)}
        id={`version-${id(x)}`}
        label={`${numberOf(items, x.at)}: ${x.name}`}
        unit={x.unit}
        text={typed[id(x)] ?? String(x.value)}
        onText={(text) => {
          setTyped({ ...typed, [id(x)]: text })
          if (!Number.isNaN(toNumber(text))) onChange(setNumber(items, x, toNumber(text)))
        }}
      />
    )),
  )
}
