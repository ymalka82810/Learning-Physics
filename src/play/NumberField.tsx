import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { parseAnswer, withCommas } from '../questions/engine'
import { Keypad } from './Keypad'

const plain = (shown: string) => shown.replaceAll(',', '')

/** מחשב, עם עכבר ומקלדת אמיתית. בינתיים רק אצל מנהלי האתר (data-preview), כמו שאר ההתאמות למחשב */
const computer = () => document.documentElement.hasAttribute('data-preview') && window.matchMedia('(hover: hover) and (pointer: fine)').matches

/**
 * שדה מספר עם המקלדת של האתר: היא עולה מתחתית המסך כשנוגעים בשדה, במקום המקלדת של הטלפון.
 * value נשמר בלי פסיקים, והם נוספים רק בתצוגה.
 */
export function NumberField({ id, value, onChange, done }: { /** כשהשדה הוא לא תשובה לבדיקה */ done?: string; id: string; value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  /** איפה הסמן צריך להיות אחרי השינוי, בספירה בלי פסיקים */
  const caret = useRef<number | null>(null)
  const [open, setOpen] = useState(false)
  const shown = withCommas(value)

  useLayoutEffect(() => {
    if (caret.current === null) return
    let at = 0
    for (let left = caret.current; left > 0 && at < shown.length; at++) if (shown[at] !== ',') left--
    input.current?.setSelectionRange(at, at)
    caret.current = null
  }, [shown])

  useEffect(() => {
    if (!open) return
    input.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    // כפתור החזרה של הטלפון סוגר את המקלדת ולא יוצא מהשאלה, בדפדפנים שתומכים בזה
    if (!('CloseWatcher' in window)) return
    const watcher = new CloseWatcher()
    watcher.onclose = () => setOpen(false)
    return () => watcher.destroy()
  }, [open])

  function update(text: string, at: number) {
    caret.current = at
    onChange(text)
  }

  function selection() {
    const { selectionStart, selectionEnd } = input.current!
    return [plain(shown.slice(0, selectionStart ?? shown.length)).length, plain(shown.slice(0, selectionEnd ?? shown.length)).length] as const
  }

  function press(key: string) {
    const [from, to] = selection()
    update(value.slice(0, from) + key + value.slice(to), from + 1)
  }

  function erase() {
    const [from, to] = selection()
    const start = from === to ? Math.max(0, from - 1) : from
    update(value.slice(0, start) + value.slice(to), start)
  }

  /** הקלדה במקלדת של מחשב, או הדבקה */
  function type(field: HTMLInputElement, event: InputEvent) {
    const at = field.selectionStart ?? field.value.length
    let text = field.value
    if (event.inputType === 'insertFromPaste') {
      const pasted = parseAnswer(text)
      // ‎0.0000001 כטקסט הוא 1e-7, ומשאירים אותו כמו שהודבק
      if (pasted !== null && !String(pasted).includes('e')) return update(String(pasted), String(pasted).length)
    }
    // פסיק שהוקלד ביד הוא נקודה עשרונית. שאר הפסיקים הם שלנו
    if (event.data === ',') text = `${text.slice(0, at - 1)}.${text.slice(at)}`
    update(plain(text), plain(text.slice(0, at)).length)
  }

  return (
    <>
      <input
        ref={input}
        id={id}
        dir="ltr"
        inputMode="none"
        autoComplete="off"
        value={shown}
        onChange={(e) => type(e.target, e.nativeEvent as InputEvent)}
        // במחשב מקלידים במקלדת, והמקלדת של האתר לא עולה
        onClick={() => !computer() && setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape') setOpen(false)
          if (e.key !== 'Backspace' || e.ctrlKey || e.altKey || e.metaKey) return
          // כך מחיקה ליד פסיק מוחקת את הספרה שלפניו
          e.preventDefault()
          erase()
        }}
      />
      <Keypad done={done} open={open} onPress={press} onErase={erase} onClose={() => setOpen(false)} />
    </>
  )
}
