import { useFile } from '../chat/files'

/** התמונה או השרטוט שהמורה צירף לשאלה */
export function TaskImage({ id }: { id: string }) {
  const { url, failed } = useFile(`taskImages/${id}`, true)
  if (failed) return <span className="muted">לא הצלחנו להציג את התמונה.</span>
  return url ? <img className="task-image" src={url} alt="תמונה או שרטוט לשאלה" /> : <span className="task-image loading" aria-label="התמונה נטענת" />
}
