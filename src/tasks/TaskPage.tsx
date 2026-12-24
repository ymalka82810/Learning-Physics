import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { Assignment } from './Assignment'
import { saveWork, useTasks } from './data'
import './tasks.css'

/** תלמיד עושה מטלה */
export function TaskPage({ taskId }: { taskId: string }) {
  const { user } = useSession()
  const mine = useTasks()
  if (mine === undefined) return <Loading />
  const task = mine?.tasks.find((t) => t.id === taskId)
  return (
    <>
      <PageHead to="tasks" place="מטלות" title={task?.title ?? 'המטלה לא נמצאה'} />
      {task ? (
        <Assignment key={taskId} task={task} saved={mine!.work[taskId]} save={(work, answered) => saveWork(mine!.classId, user.uid, task.id, work, answered)} back={{ href: '#/tasks', name: 'לכל המטלות' }} />
      ) : (
        <p>ייתכן שהמורה מחק אותה.</p>
      )}
    </>
  )
}
