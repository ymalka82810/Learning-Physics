import { chainOf, slotsOf } from '../slots'
import type { Item } from '../tasks'
import { leadText } from './engine'
import { newStart } from './StartForm'
import { sectionName } from './say'
import { SectionText } from './SectionForm'
import { TOPICS } from './topics'
import type { ChainItem, Start } from './types'
import { AnswerList, Live, Say, StoryView, Timeline } from './ui'

/** בחירת נושא לשאלה חדשה. מתחילה מדוגמה מלאה, שאפשר לשנות */
export function TopicList({ onPick }: { onPick: (start: Start) => void }) {
  const groups = [...new Set(TOPICS.map((t) => t.group))]
  return groups.map((group) => (
    <section key={group}>
      <h2>{group}</h2>
      <div className="choices-list">
        {TOPICS.filter((t) => t.group === group).map((t) => (
          <button key={t.id} type="button" className="choice-card" onClick={() => onPick(newStart(t.id))}>
            <strong>{t.name}</strong>
            <span>{t.about}</span>
          </button>
        ))}
      </div>
    </section>
  ))
}

/** סעיף אחד עם התשובות, למורה בלבד */
export function SectionView({ items, at, live }: { items: Item[]; at: number; live?: boolean }) {
  const chain = chainOf(items, at)
  if (!chain) return <p className="muted">השאלה הזאת כבר לא נמצאת באתר.</p>
  const { start, steps, index, g } = chain
  const [step, solved] = [steps[index]!, chain.solved[index]!]
  if (solved.problem)
    return (
      <p className="feedback wrong">
        <Say text={solved.problem} />
      </p>
    )
  const slots = slotsOf(items, at)
  return (
    <>
      {solved.warn && (
        <p className="feedback hint">
          שימו לב, זה לא הגיוני: <Say text={solved.warn} /> התשובות הן אלה שכתבתם, והתלמיד לא רואה את ההערה הזאת.
        </p>
      )}
      {live && step.live && <Live start={start} step={step} solved={solved} g={g} />}
      <SectionText step={step} lead={leadText(start, step, solved, index)} answers={solved.answers} />
      <AnswerList answers={solved.answers} />
      {slots.some((s) => s.choices) && (
        <small>
          לבחירה:{' '}
          <Say own text={slots
            .filter((s) => s.choices)
            .map((s) => [...s.choices!.map((c) => c.label), ...(s.other ? ['אחר'] : [])].join(' , '))
            .join(' | ')} />
        </small>
      )}
      {step.recap && <p className="muted">לפני הסעיף התלמיד מקבל את הערכים הנכונים עד כאן.</p>}
    </>
  )
}

/** כל השאלה, עם התשובות והעריכה */
export function ChainOverview({ items, group, back, onRemove }: { items: Item[]; group: number[]; back: string; onRemove: (at: number) => void }) {
  const chain = chainOf(items, group[0]!)!
  return (
    <>
      <section className="card">
        <h2>ההתחלה</h2>
        <StoryView start={chain.start} g={chain.g} steps={chain.steps} />
        <a className="button small" href={`#/${back}/story`}>
          לערוך את ההתחלה
        </a>
      </section>
      {group.map((i, n) => (
        <section key={i} className="card" data-bad={chain.solved[n]!.problem ? true : undefined}>
          <h2>{sectionName(n)}</h2>
          <SectionView items={items} at={i} live />
          <div className="actions">
            <a className="button small" href={`#/${back}/edit/${i}`}>
              לערוך
            </a>
            {group.length > 1 && (
              <button className="button small delete" onClick={() => onRemove(i)}>
                להסיר
              </button>
            )}
          </div>
        </section>
      ))}
      <Timeline start={chain.start} steps={chain.steps} solved={chain.solved} />
    </>
  )
}

export const isChain = (item: Item | undefined): item is ChainItem => item?.kind === 'chain'
