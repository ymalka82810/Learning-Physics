import type { Scene } from './scene'

/**
 * כמה קטעים בזה אחר זה. לשאלה מתגלגלת שמוצגת שלמה: הטקסט שלה מתאר את כל הקטעים,
 * ולכן רואים את כולם, עם כל הכוחות, ולא רק את האחרון.
 */
export function inTurn(scenes: Scene[]): Scene {
  const last = scenes.at(-1)!
  if (scenes.length === 1) return last
  const starts = scenes.map((_, i) => scenes.slice(0, i).reduce((sum, s) => sum + s.duration, 0))
  const before = starts.at(-1)!
  return {
    ...last,
    duration: before + last.duration,
    revealUntil: before + last.revealUntil,
    still: scenes.every((s) => s.still),
    label: scenes.map((s) => s.label).join('. אחר כך '),
    // ניחוש של תשובה מצויר על הקטע האחרון בלבד
    tries: last.tries?.map((t) => ({
      ...t,
      draw: (c, view, given) => {
        if (view.t >= before) t.draw(c, { ...view, t: view.t - before }, given)
      },
    })),
    draw(c, view) {
      const at = starts.findLastIndex((from) => view.t >= from - 1e-9)
      const i = Math.max(0, at)
      c.save()
      scenes[i]!.draw(c, { ...view, t: Math.min(scenes[i]!.duration, view.t - starts[i]!) })
      c.restore()
    },
  }
}
