import type { ReactNode } from 'react'
import './nerdy.css'

/** ציורים קטנים כמו בשולי מחברת. b הוא קו כחול ו־r קו אדום. */
const drawings = {
  parabola: (
    <>
      <path d="M8 74h104M10 76V8" />
      <path className="b" strokeDasharray="5 5" d="M12 72C36-6 78-6 104 72" />
      <path className="r" d="M22 45l12-23m-9 5l9-5 1 10M57 14h24m-7-5l7 5-7 5M92 45l9 23m1-10l-1 10-9-5" />
    </>
  ),
  block: (
    <>
      <path d="M8 66h104M40 38h38v28H40z" />
      <path className="r" d="M59 50V8m-5 8l5-8 5 8M59 52v34m-5-8l5 8 5-8" />
      <path className="b" d="M78 52h32m-8-5l8 5-8 5M40 60H16m7-5l-7 5 7 5" />
    </>
  ),
  graph: (
    <>
      <path d="M14 8v66h98M10 14l4-6 4 6M106 70l6 4-6 4" />
      <path className="b" d="M14 74L48 28h34l26 46" />
      <path className="r" d="M30 72l10-20M42 72l16-40M56 72l16-40M70 72l14-34M84 72l8-18" />
    </>
  ),
  pendulum: (
    <>
      <path d="M24 8h72M60 8l32 50" />
      <path strokeDasharray="4 5" d="M60 8v62M30 58c18 16 42 16 62 0" />
      <circle className="b" cx="95" cy="63" r="8" />
      <path className="r" d="M95 72v16m-5-6l5 6 5-6" />
    </>
  ),
  spring: (
    <>
      <path d="M8 12v56M8 68h104" />
      <path className="b" d="M8 48h10l5-12 9 24 9-24 9 24 9-24 9 24 5-12h8" />
      <path d="M81 32h24v34H81z" />
      <path className="r" d="M93 22h20m-7-5l7 5-7 5" />
    </>
  ),
  incline: (
    <>
      <path d="M8 74h104L112 18z" />
      <path className="b" d="M52 44l20-11 9 16-20 11z" />
      <path className="r" d="M66 47v34m-5-7l5 7 5-7M66 47L55 25m-1 9l1-9 8 5" />
      <path d="M30 74c0-4-1-7-3-10" />
    </>
  ),
  atom: (
    <>
      <ellipse cx="60" cy="42" rx="46" ry="15" />
      <ellipse cx="60" cy="42" rx="46" ry="15" transform="rotate(60 60 42)" />
      <ellipse cx="60" cy="42" rx="46" ry="15" transform="rotate(120 60 42)" />
      <circle className="r" cx="60" cy="42" r="5" />
      <circle className="b" cx="105" cy="39" r="3" />
    </>
  ),
  apple: (
    <>
      <path className="r" d="M60 20c-14-10-27 0-25 15 2 13 13 23 25 17 12 6 23-4 25-17 2-15-11-25-25-15z" />
      <path d="M60 20c0-8 4-12 10-14M62 12c-7-5-12-4-16 0 6 4 11 4 16 0" />
      <path className="b" d="M60 58v28m-6-8l6 8 6-8" />
    </>
  ),
  truck: (
    <>
      <path d="M10 26h56v38H10zM66 38h20l12 14v12H66M8 72h104" />
      <circle cx="28" cy="66" r="7" />
      <circle cx="82" cy="66" r="7" />
      <path className="r" d="M60 14h36m-8-5l8 5-8 5" />
    </>
  ),
  train: (
    <>
      <path d="M14 22h52v40H14zM66 34h34v28H66M88 34V20h8v14M6 74h108" />
      <circle cx="28" cy="66" r="7" />
      <circle cx="52" cy="66" r="7" />
      <circle cx="88" cy="66" r="7" />
      <path className="b" d="M22 30h14v12H22zM44 30h14v12H44z" />
      <path className="r" d="M92 14c4-8 12-2 16-8" />
    </>
  ),
  trees: (
    <>
      <path d="M34 78V60M34 12L18 36h10L14 60h40L40 36h10zM84 78V66M84 28L70 48h8L66 66h36L90 48h8zM8 78h104" />
      <path className="b" d="M60 10l-4 10M72 6l-4 10M108 12l-4 10M104 34l-4 10" />
    </>
  ),
  mountain: (
    <>
      <path d="M6 78L44 14l24 40 14-20 32 44zM32 34l8 6 5-6 6 7 6-6" />
      <path className="b" d="M92 10v12M86 16h12M88 12l8 8M96 12l-8 8M14 22v8M10 26h8" />
    </>
  ),
  podium: (
    <>
      <path d="M8 78h104M14 78V54h30v24M44 78V38h32v40M76 78V62h30v16" />
      <path className="r" d="M60 8l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" />
      <path className="b" d="M57 50l5-4v18M24 62c8-5 14 2 2 10h12M85 67c12-3 10 4 3 4 8 0 9 8-3 5" />
    </>
  ),
  chat: (
    <>
      <path d="M10 12h68v36H36L22 60V48H10z" />
      <path d="M84 30h26v34h-10v12L88 64H52v-8" />
      <path className="b" d="M22 24h44M22 36h28" />
      <circle className="r" cx="68" cy="56" r="1.5" />
      <circle className="r" cx="80" cy="47" r="1.5" />
      <circle className="r" cx="94" cy="47" r="1.5" />
    </>
  ),
  cards: (
    <>
      <path d="M20 20l34-8 14 56-34 8zM66 16l36 4-7 58-36-4" />
      <path className="b" d="M34 34l14-3M37 46l14-3M42 40l2 0" />
      <path className="r" d="M78 36c1-8 13-7 12 1-1 6-8 6-8 13M81 59v1" />
    </>
  ),
  house: (
    <>
      <path d="M18 44v34h56V44M10 48l36-32 36 32M38 78V58h16v20M8 78h104" />
      <path className="r" d="M62 22c2-8 10-6 10-14" />
      <path className="b" d="M96 78V54m0-26c-14 6-14 24 0 26 14-2 14-20 0-26z" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type DoodleName = keyof typeof drawings
/** הציורים של פיזיקה, שמתאימים לכל מקום */
export const DOODLES: DoodleName[] = ['parabola', 'block', 'graph', 'pendulum', 'spring', 'incline', 'atom', 'apple']

export function Doodle({ name }: { name: DoodleName }) {
  return (
    <svg className="doodle" viewBox="0 0 120 90" aria-hidden="true">
      {drawings[name]}
    </svg>
  )
}
