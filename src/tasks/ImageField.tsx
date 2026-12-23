import { useState } from 'react'
import { errorText } from '../shared/errors'
import { addImage } from './images'
import { SketchPad } from './SketchPad'
import { TaskImage } from './TaskImage'

/** צירוף תמונה מהמכשיר, או שרטוט, לשאלה של המורה */
export function ImageField({ image, onChange, onBusy }: { image: string | undefined; onChange: (image: string | undefined) => void; onBusy: (busy: boolean) => void }) {
  const [sketching, setSketching] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function add(source: Blob) {
    setBusy(true)
    onBusy(true)
    setError(null)
    try {
      onChange(await addImage(source))
      setSketching(false)
    } catch (e) {
      setError(`התמונה לא נשמרה. ${errorText(e) ?? ''}`)
    }
    setBusy(false)
    onBusy(false)
  }

  return (
    <div>
      <h3>תמונה או שרטוט (לא חובה)</h3>
      {image && <TaskImage id={image} />}
      {sketching ? (
        <SketchPad onDone={(blob) => void add(blob)} onCancel={() => setSketching(false)} />
      ) : (
        <div className="actions">
          <label className="button small file">
            {image ? 'להחליף תמונה' : 'לצרף תמונה'}
            <input
              type="file"
              accept="image/*"
              className="sr"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void add(file)
              }}
            />
          </label>
          <button type="button" className="button small" disabled={busy} onClick={() => setSketching(true)}>
            לצייר שרטוט
          </button>
          {image && (
            <button type="button" className="button small" disabled={busy} onClick={() => onChange(undefined)}>
              להסיר
            </button>
          )}
        </div>
      )}
      {busy && <p className="muted">שומרים את התמונה…</p>}
      {error && <p className="feedback wrong">{error}</p>}
    </div>
  )
}
