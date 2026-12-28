import { useEffect, useMemo, useState } from 'react'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { addPage, chunksNeeded, freeSlots, loadPages, movePage, pageName, readSource, removePage, type Page, type SolutionKey } from './solution'
import './solution.css'

/** הקבצים של תלמיד בעבודה אחת. חי במסך של כל העבודה, כדי שהעלאה לא תיעלם כשעוברים בין סעיפים */
export function useSolution(key: SolutionKey | undefined, on: boolean, changed?: (count: number) => void) {
  const [pages, setPages] = useState<Page[]>()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const active = on && !!key
  async function reload() {
    const found = await loadPages(key!)
    setPages(found)
    return found
  }
  useEffect(() => {
    if (active) reload().catch((e) => setError(`הקבצים לא נטענו. ${errorText(e) ?? ''}`))
  }, [active, key?.work, key?.uid])

  async function run(label: string, action: () => Promise<unknown>) {
    setBusy(label)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError((e as { code?: string }).code ? `זה לא נשמר. ${errorText(e) ?? ''}` : (e as Error).message)
    }
    try {
      // קודם טוענים: בתוך changed?.(…) הטעינה לא הייתה קורית כשאין changed
      const found = await reload()
      changed?.(found.length)
    } catch (e) {
      setError(`הקבצים לא נטענו. ${errorText(e) ?? ''}`)
    }
    setBusy(null)
  }

  return {
    pages,
    busy,
    error,
    add: (files: File[]) =>
      run('מכינים את הקבצים…', async () => {
        let now = await reload()
        let order = Math.max(0, ...now.map((p) => p.order))
        for (const [i, file] of files.entries()) {
          setBusy(files.length > 1 ? `מעלים ${i + 1} מתוך ${files.length}…` : 'מעלים…')
          const source = await readSource(file)
          const free = freeSlots(now)
          await addPage(key!, source, ++order, free)
          now = [...now, { group: String(order), order, ...source, slots: free.slice(0, chunksNeeded(source.data.length)) }]
        }
      }),
    remove: (page: Page) => run('מסירים…', () => removePage(key!, page)),
    /** מקדים עמוד אחד */
    up: (i: number) =>
      run('מסדרים…', async () => {
        const [before, page] = [pages![i - 1]!, pages![i]!]
        await movePage(key!, page, before.order)
        await movePage(key!, before, page.order === before.order ? before.order + 1 : page.order)
      }),
  }
}

function useUrl(page: Page) {
  const url = useMemo(() => URL.createObjectURL(new Blob([page.data as BlobPart], { type: page.type })), [page.data, page.type])
  useEffect(() => () => URL.revokeObjectURL(url), [url])
  return url
}

function PageRow({ page, name, children }: { page: Page; name: string; children?: React.ReactNode }) {
  const url = useUrl(page)
  return (
    <li>
      {page.broken ? (
        <p className="feedback wrong">{name}: ההעלאה נקטעה, ואי אפשר לפתוח את הקובץ.</p>
      ) : (
        <a href={url} download={name}>
          {page.type === 'application/pdf' ? <span className="pdf">PDF</span> : <img src={url} alt="" />}
          <span>
            {/* בלי הסיומת, כי בשורה בעברית היא מתהפכת. בקובץ שיורד היא נשארת */}
            {name.replace(/\.\w+$/, '')}
            <small>לחיצה מורידה את הקובץ</small>
          </span>
        </a>
      )}
      {children}
    </li>
  )
}

/** התלמיד מצרף את דף הפתרון. solution חסר בתצוגה למורה */
export function SolutionUpload({ solution, student, kind }: { solution: ReturnType<typeof useSolution> | undefined; student: string; kind: SolutionKey['kind'] }) {
  const pages = solution?.pages ?? []
  return (
    <section className="card handin">
      <h2>דף פתרון מלא</h2>
      <p>
        פתרתם על דף? מצלמים את כל הדפים ומעלים יחד, או מעלים קובץ PDF. אין צורך לשנות שמות: האתר קורא לכל קובץ בשם שלכם, ״פתרון {kind === 'exam' ? 'המבחן' : 'המטלה'}״ ומספר
        העמוד.
      </p>
      {kind === 'exam' && <p className="feedback hint">מעלים לפני שמגישים, בתוך זמן המבחן.</p>}
      {pages.length > 0 && (
        <ol className="handin-pages">
          {pages.map((page, i) => (
            <PageRow key={page.group} page={page} name={pageName(student, kind, i + 1, page.type)}>
              <div className="actions">
                {i > 0 && (
                  <button type="button" className="button small" disabled={!!solution!.busy} onClick={() => void solution!.up(i)}>
                    להקדים
                  </button>
                )}
                <Confirm label="להסיר" className="button small delete" title="להסיר את הקובץ?" action="כן, להסיר" onConfirm={() => solution!.remove(page)}>
                  <p>הקובץ יימחק מהעבודה. אפשר להעלות אותו שוב.</p>
                </Confirm>
              </div>
            </PageRow>
          ))}
        </ol>
      )}
      <label className="button file">
        {pages.length ? 'להוסיף עוד' : 'לבחור תמונות או PDF'}
        <input
          type="file"
          accept="image/*,application/pdf"
          multiple
          className="sr"
          disabled={!solution || !!solution.busy}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length) void solution!.add(files)
          }}
        />
      </label>
      {!solution && <p className="muted">בתצוגה למורה לא מעלים קבצים.</p>}
      {solution?.busy && <p role="status">{solution.busy}</p>}
      {solution?.error && (
        <p className="feedback wrong" role="alert">
          {solution.error}
        </p>
      )}
    </section>
  )
}

/** דף הפתרון לקריאה. נטען רק כשמבקשים, כדי לא להוריד את הקבצים של כל הכיתה */
export function SolutionView({ of, student }: { of: SolutionKey; student: string }) {
  const [open, setOpen] = useState(false)
  const { pages, error } = useSolution(of, open)
  if (!open)
    return (
      <button type="button" className="button small" onClick={() => setOpen(true)}>
        להציג את דף הפתרון
      </button>
    )
  return (
    <div className="handin">
      <strong>דף הפתרון</strong>
      {error ? <p className="feedback wrong">{error}</p> : !pages ? <p className="muted">טוענים…</p> : pages.length === 0 ? <p className="muted">לא צורף קובץ.</p> : (
        <ol className="handin-pages">
          {pages.map((page, i) => (
            <PageRow key={page.group} page={page} name={pageName(student, of.kind, i + 1, page.type)} />
          ))}
        </ol>
      )}
    </div>
  )
}
