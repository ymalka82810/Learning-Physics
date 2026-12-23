import { useEffect, useRef, useState, type PointerEvent } from 'react'

const WIDTH = 800
const HEIGHT = 600
const TOOLS = [
  ['pen', 'עט'],
  ['line', 'קו ישר'],
  ['arrow', 'חץ'],
] as const
type Tool = (typeof TOOLS)[number][0]
type Point = [number, number]
interface Stroke {
  tool: Tool
  points: Point[]
}

function draw(pen: CanvasRenderingContext2D, strokes: Stroke[]) {
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  pen.strokeStyle = '#0d2438'
  pen.lineWidth = 4
  pen.lineCap = pen.lineJoin = 'round'
  for (const { tool, points } of strokes) {
    const [from, ...rest] = points
    const to = rest.at(-1) ?? from!
    pen.beginPath()
    pen.moveTo(...from!)
    for (const point of tool === 'pen' ? rest : [to]) pen.lineTo(...point)
    if (tool === 'arrow') {
      const angle = Math.atan2(to[1] - from![1], to[0] - from![0])
      for (const side of [-0.45, 0.45]) {
        pen.moveTo(...to)
        pen.lineTo(to[0] - 22 * Math.cos(angle + side), to[1] - 22 * Math.sin(angle + side))
      }
    }
    pen.stroke()
  }
}

/** לוח לשרטוט באצבע: כוחות, מסלולים, גופים */
export function SketchPad({ onDone, onCancel }: { onDone: (image: Blob) => void; onCancel: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [tool, setTool] = useState<Tool>('pen')
  const [strokes, setStrokes] = useState<Stroke[]>([])
  const drawing = useRef<number | null>(null)
  useEffect(() => draw(canvas.current!.getContext('2d')!, strokes), [strokes])

  const at = (e: PointerEvent): Point => {
    const box = canvas.current!.getBoundingClientRect()
    return [((e.clientX - box.left) * WIDTH) / box.width, ((e.clientY - box.top) * HEIGHT) / box.height]
  }

  return (
    <div className="sketch">
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        aria-label="לוח שרטוט"
        onPointerDown={(e) => {
          if (drawing.current !== null) return
          drawing.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          setStrokes([...strokes, { tool, points: [at(e)] }])
        }}
        onPointerMove={(e) => {
          if (drawing.current !== e.pointerId) return
          const point = at(e)
          setStrokes((old) => [...old.slice(0, -1), { ...old.at(-1)!, points: [...old.at(-1)!.points, point] }])
        }}
        onPointerUp={() => (drawing.current = null)}
        onPointerCancel={() => (drawing.current = null)}
      />
      <div className="actions">
        {TOOLS.map(([id, name]) => (
          <button key={id} type="button" className="button small" aria-pressed={tool === id} onClick={() => setTool(id)}>
            {name}
          </button>
        ))}
        <button type="button" className="button small" disabled={strokes.length === 0} onClick={() => setStrokes(strokes.slice(0, -1))}>
          ביטול קו
        </button>
      </div>
      <div className="actions">
        <button type="button" className="button primary" disabled={strokes.length === 0} onClick={() => canvas.current!.toBlob((blob) => blob && onDone(blob), 'image/png')}>
          לצרף את השרטוט
        </button>
        <button type="button" className="button" onClick={onCancel}>
          לסגור
        </button>
      </div>
    </div>
  )
}
