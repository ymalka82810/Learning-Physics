const COLORS = ['#f2b632', '#0a5cbd', '#e2472b', '#1f9d61', '#8d4fd0']
const GRAVITY = 1100

interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  turn: number
  spin: number
  color: string
  born: number
  life: number
}

/** קונפטי על קנבס שמכסה את המסך. burst מקבל מקום ביחידות של המסך, stop מנקה הכול. */
export function confetti(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const { innerWidth: w, innerHeight: h } = window
  canvas.width = w * ratio
  canvas.height = h * ratio
  c.scale(ratio, ratio)
  let pieces: Piece[] = []
  let frame = 0
  let last = 0

  function tick(now: number) {
    const dt = Math.min(0.04, (now - last) / 1000)
    last = now
    c.clearRect(0, 0, w, h)
    pieces = pieces.filter((p) => now - p.born < p.life && p.y < h + 20)
    for (const p of pieces) {
      p.vy += GRAVITY * dt
      p.vx *= 1 - 1.4 * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.turn += p.spin * dt
      c.save()
      c.globalAlpha = Math.min(1, (p.life - (now - p.born)) / 400)
      c.translate(p.x, p.y)
      c.rotate(p.turn)
      // הרוחב משתנה עם הסיבוב, וכך הפתק נראה כאילו הוא מתהפך באוויר
      c.scale(Math.cos(p.turn * 1.7), 1)
      c.fillStyle = p.color
      c.fillRect(-p.size / 2, -p.size / 3, p.size, p.size / 1.5)
      c.restore()
    }
    frame = pieces.length > 0 ? requestAnimationFrame(tick) : 0
  }

  return {
    burst(x: number, y: number, count: number) {
      const now = performance.now()
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 120 + Math.random() * 520
        pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 260,
          size: 7 + Math.random() * 7,
          turn: Math.random() * 6,
          spin: (Math.random() - 0.5) * 14,
          color: COLORS[i % COLORS.length]!,
          born: now,
          life: 1500 + Math.random() * 900,
        })
      }
      if (!frame) {
        last = now
        frame = requestAnimationFrame(tick)
      }
    },
    stop: () => cancelAnimationFrame(frame),
  }
}
