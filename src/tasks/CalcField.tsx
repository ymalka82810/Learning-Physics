import { useLayoutEffect, useRef, useState } from 'react'
import { Keypad } from '../play/Keypad'

/** שדה לתרגיל, עם המקלדת של האתר במצב מחשבון. */
export function CalcField({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const caret = useRef<number | null>(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (caret.current === null) return
    input.current?.setSelectionRange(caret.current, caret.current)
    caret.current = null
  }, [value])

  function replace(from: number, to: number, text: string) {
    caret.current = from + text.length
    onChange(value.slice(0, from) + text + value.slice(to))
  }
  const selection = () => [input.current!.selectionStart ?? value.length, input.current!.selectionEnd ?? value.length] as const

  return (
    <>
      <input
        ref={input}
        id={id}
        dir="ltr"
        inputMode="none"
        autoComplete="off"
        maxLength={200}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      />
      <Keypad
        calculator
        done="סיום"
        open={open}
        onPress={(key) => replace(...selection(), key)}
        onErase={() => {
          const [from, to] = selection()
          replace(from === to ? Math.max(0, from - 1) : from, to, '')
        }}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
