import { unitText } from '../questions/unitText'
import { TextWithUnits } from '../questions/Formula'
import { useEffect, useMemo, useRef, useState } from 'react'
import { SceneView } from '../engine/SceneView'
import type { Scene } from '../engine/scene'
import { setEffectClock } from '../engine/effects'
import { loadSkins, type Skins } from '../engine/vehicles'
import { NumberField } from '../play/NumberField'
import { usePreview } from '../account/preview'
import { CalcButton } from '../calculator/CalcButton'
import { written } from '../shared/notation'
import { formatNumber, isClose, parseAnswer } from '../questions/engine'
import { closeGuess, graphProblems } from './logic'
import type { Calc, Graph, Guess } from './types'

interface Props<T> {
  item: T
  values: (number | null)[] | undefined
  done: boolean
  onChange: (values: (number | null)[]) => void
  onCheck: (right: boolean, next: { feedback: string[]; tried: string }) => void
}

/** לוחצים על נקודה בכל עמודה של זמן, והקו נבנה מהן */
export function DrawGraph({ item, values, done, onChange, onCheck }: Props<Graph>) {
  const { times, levels, answer } = item
  const chosen = done ? answer : times.map((_, i) => values?.[i] ?? null)
  const top = Math.max(...levels)
  const x = (time: number) => 62 + (time / times.at(-1)!) * 258
  const y = (value: number) => 196 - (value / top) * 170
  const line = chosen.flatMap((v, i) => (v === null ? [] : [`${x(times[i]!)},${y(v)}`])).join(' ')
  return (
    <>
      <svg className="draw-graph" viewBox="0 0 346 232" direction="ltr" role="group" aria-label={`ציור גרף ${item.value} לפי הזמן`}>
        <path className="axis" d="M62 14V196H334" />
        <text x="68" y="14">{item.value}</text>
        <text x="336" y="176" textAnchor="end">{written('t [s]')}</text>
        {levels.map((v) => (
          <text key={v} x="42" y={y(v) + 4} textAnchor="end">{v}</text>
        ))}
        {times.map((t) => (
          <text key={t} x={x(t)} y="222" textAnchor="middle">{t}</text>
        ))}
        <polyline points={line} />
        {times.map((t, i) =>
          levels.map((v) => (
            <circle
              key={`${t}/${v}`}
              className="spot"
              cx={x(t)}
              cy={y(v)}
              r="11"
              data-on={chosen[i] === v}
              role="button"
              tabIndex={done ? -1 : 0}
              aria-label={`בשנייה ${t}: ${v}`}
              aria-pressed={chosen[i] === v}
              onClick={() => !done && onChange(chosen.map((old, at) => (at === i ? v : old)))}
              onKeyDown={(e) => {
                if (done || (e.key !== 'Enter' && e.key !== ' ')) return
                e.preventDefault()
                onChange(chosen.map((old, at) => (at === i ? v : old)))
              }}
            />
          )),
        )}
      </svg>
      {!done && (
        <div className="actions">
          <button
            className="button primary"
            disabled={chosen.includes(null)}
            onClick={() => {
              const found = graphProblems(item, chosen)
              onCheck(found.length === 0, { feedback: found, tried: chosen.join() })
            }}
          >
            בדיקה
          </button>
        </div>
      )}
    </>
  )
}

/** הציור בתחילת התנועה, עם דגל שמזיזים. אחרי התשובה מריצים את כל התנועה, והדגל נשאר */
export function GuessPlace({ item, skins, values, done, onChange, onCheck }: Props<Guess> & { skins: Skins }) {
  const scene = useMemo(() => item.scene(), [item])
  const value = values?.[0] ?? Math.round(item.max / 2)
  const mark = scene.tries!.find((t) => t.mark && Math.abs(t.value - item.answer) < 1e-6)!.mark!
  const marked = useMemo<Scene>(
    () => ({
      ...scene,
      draw(c, view) {
        scene.draw(c, view)
        mark(c, view, value)
      },
    }),
    [scene, value, done],
  )
  return (
    <>
      {done ? <SceneView scene={marked} revealed skins={skins} /> : <Still scene={marked} skins={skins} />}
      {!done && (
        <>
          <label className="guess-place">
            <span>
              הדגל שלכם: <strong dir="ltr">{formatNumber(value)} m</strong>
            </span>
            <input type="range" dir="ltr" min={0} max={item.max} step={1} value={value} onChange={(e) => onChange([Number(e.target.value)])} />
          </label>
          <div className="actions">
            <button
              className="button primary"
              onClick={() => {
                const right = closeGuess(item.answer, item.max, value)
                onCheck(right, { feedback: right ? [] : [value < item.answer ? 'רחוק יותר.' : 'קרוב יותר.'], tried: String(value) })
              }}
            >
              לשם!
            </button>
          </div>
        </>
      )}
    </>
  )
}

export function Still({ scene, skins }: { scene: Scene; skins: Skins }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const paint = () => {
      const el = canvas.current
      const c = el?.getContext('2d')
      if (!el || !c || !el.clientWidth) return
      const ratio = window.devicePixelRatio || 1
      el.width = Math.round(el.clientWidth * ratio)
      el.height = Math.round(el.clientHeight * ratio)
      c.setTransform(ratio, 0, 0, ratio, 0, 0)
      setEffectClock(0, Infinity)
      scene.draw(c, { w: el.clientWidth, h: el.clientHeight, t: 0, skins })
    }
    paint()
    void loadSkins(skins).then(paint)
  }, [scene, skins])
  return (
    <figure className="scene">
      <canvas ref={canvas} role="img" aria-label={scene.label} />
    </figure>
  )
}

/** חישוב באירוע גדול */
export function TypeAnswer({ item, done, onCheck }: { item: Calc; done: boolean; onCheck: Props<Calc>['onCheck'] }) {
  const [raw, setRaw] = useState('')
  const [problem, setProblem] = useState(false)
  const preview = usePreview()
  if (done)
    return (
      <p className="feedback hint">
        התשובה: {formatNumber(item.answer)} {item.unit}
      </p>
    )
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const value = parseAnswer(raw)
        setProblem(value === null)
        if (value === null) return
        const right = isClose(value, item.answer)
        onCheck(right, { feedback: right ? [] : [value < item.answer ? 'קטן מדי.' : 'גדול מדי.'], tried: String(value) })
      }}
    >
      <label htmlFor={item.id} className="sr">
        התשובה שלך
      </label>
      <div className="answer">
        <NumberField id={item.id} value={raw} onChange={setRaw} />
        <span>
          <TextWithUnits text={unitText(item.unit)} />
        </span>
        <CalcButton onCopy={setRaw} />
        {preview && raw !== '' && (
          <button type="submit" className="button primary answer-check">
            בדיקה
          </button>
        )}
      </div>
      {problem && <p className="feedback wrong">כתבו מספר בלבד, למשל 12 או 2.5.</p>}
    </form>
  )
}
