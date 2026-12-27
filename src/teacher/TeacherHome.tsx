import type { ClassInfo } from '../admin/data'
import { Doodle } from '../nerdy/Doodle'
import { Tile, Tiles } from '../shared/Tiles'
import { dayOf, isStudied, playable, storyShown } from '../study/plan'
import { useClassPlan } from '../study/useStudyPlan'
import { useMisses, useTasks, waitingExams, waitingTasks } from '../tasks/data'
import { TeacherArea } from './TeacherArea'

/** מסך הבית של המורה: מה שהתלמידים עושים, הוא מכין, פותח ובודק. */
export function TeacherHome() {
  return <TeacherArea title="מה מלמדים עכשיו?" home>{(info) => <Areas key={info.id} info={info} />}</TeacherArea>
}

function Areas({ info }: { info: ClassInfo }) {
  const plan = useClassPlan(info.id)
  const fresh = useMisses().fresh[info.id] ?? 0
  // מורה שלומד גם בכיתה של מורה אחר מקבל בה מטלות ומבחנים
  const mine = useTasks()
  const open = plan === undefined ? null : playable.filter((s) => isStudied(plan, s.id, dayOf())).length
  return (
    <Tiles>
      <Tile href={`#/tasks/class/${info.id}`} name="מטלות" picture={<Doodle name="apple" />} badge={fresh + waitingTasks(mine)}>
        {fresh > 0 ? `תשובות לא נכונות חדשות: ${fresh}` : 'להכין מטלה ולראות תוצאות'}
      </Tile>
      <Tile href={`#/tasks/class/${info.id}/exams`} name="מבחנים" picture={<Doodle name="pendulum" />} badge={waitingExams(mine)}>
        להכין מבחן ולראות תוצאות
      </Tile>
      <Tile href={`#/practice/class/${info.id}`} name="תרגול" picture={<Doodle name="graph" />}>
        {open === null ? 'מה פתוח לכיתה' : !plan?.on ? 'כל הנושאים פתוחים' : `פתוחים ${open} מתוך ${playable.length} נושאים`}
      </Tile>
      <Tile href={`#/story/class/${info.id}`} name="סיפור" picture={<Doodle name="mountain" />}>
        {plan === undefined ? 'האם הכיתה רואה אותו' : storyShown(plan) ? 'מוצג לתלמידים' : 'מוסתר מהתלמידים'}
      </Tile>
      <Tile wide href={`#/tasks/class/${info.id}/grades`} name="ציונים" picture={<Doodle name="podium" />}>
        כל המטלות והמבחנים בטבלה אחת
      </Tile>
      <Tile wide href="#/guide" name="עזרה למורה" picture={<Doodle name="chat" />}>
        איך מכינים מבחן ורואים תוצאות
      </Tile>
    </Tiles>
  )
}
