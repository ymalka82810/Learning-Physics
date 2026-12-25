import type { Scene } from './scene'

/** מזג האוויר או שעת היום שהסיפור מתאר. בלי sky הציור הוא יום בהיר. */
export type Sky = 'clouds' | 'rain' | 'drizzle' | 'storm' | 'wind' | 'snow' | 'dusk'

let current: Sky | undefined

/** השמיים של הציור שמצויר עכשיו. drawLandscape קורא את זה */
export const skyNow = () => current

export const SKIES: Record<Sky, { top: string; bottom: string; sun: string | null; hills: [string, string]; ground: [string, string]; clouds: string | null }> = {
  clouds: { top: '#a9bccb', bottom: '#e3e9ee', sun: null, hills: ['#a3bcc0', '#79a298'], ground: ['#d9b36c', '#b98d48'], clouds: '#eef1f4' },
  wind: { top: '#a9bccb', bottom: '#e3e9ee', sun: null, hills: ['#a3bcc0', '#79a298'], ground: ['#d9b36c', '#b98d48'], clouds: '#dde3e9' },
  drizzle: { top: '#94a9bb', bottom: '#d5dee5', sun: null, hills: ['#94adb3', '#6d948c'], ground: ['#c29f62', '#9d7a40'], clouds: '#c5ced7' },
  rain: { top: '#71879d', bottom: '#c2ced8', sun: null, hills: ['#809aa3', '#5d827c'], ground: ['#b08f58', '#8b6c38'], clouds: '#a3b0bd' },
  storm: { top: '#4f6178', bottom: '#aab8c6', sun: null, hills: ['#6d858f', '#4d6f6b'], ground: ['#a4844f', '#7f6232'], clouds: '#7b8999' },
  snow: { top: '#b7cfe2', bottom: '#eef5fa', sun: '#fdfaf0', hills: ['#dbe8ef', '#bfd4dd'], ground: ['#f4f8fb', '#c5d6e2'], clouds: '#ffffff' },
  dusk: { top: '#5a5f95', bottom: '#f6b98a', sun: '#ffb45c', hills: ['#8d7e9c', '#5f6b82'], ground: ['#b9925a', '#8f6c38'], clouds: null },
}

const fraction = (value: number) => value - Math.floor(value)
/** מספר קבוע בין 0 ל־1 לכל טיפה, כדי שהציור לא יזכור דבר בין ציור לציור */
const scatter = (i: number, k: number) => fraction(Math.sin(i * 12.9898 + k) * 43758.5453)

/** מה שיורד או נושב לפני כל הציור. time בשניות של צפייה */
function weather(c: CanvasRenderingContext2D, sky: Sky, w: number, h: number, time: number) {
  c.save()
  c.lineCap = 'round'
  const drops = { drizzle: 26, rain: 60, storm: 90 }[sky as 'rain'] ?? 0
  if (drops) {
    const lean = sky === 'storm' ? 0.55 : 0.2
    c.strokeStyle = 'rgba(70, 105, 150, 0.55)'
    c.lineWidth = 1.5
    for (let i = 0; i < drops; i++) {
      const y = fraction(scatter(i, 2) + time * (1.1 + 0.4 * scatter(i, 3))) * h
      const x = fraction(scatter(i, 1) + (y / w) * lean) * w
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 9 * lean, y + 9)
      c.stroke()
    }
  }
  if (sky === 'snow') {
    c.fillStyle = '#fff'
    c.strokeStyle = 'rgba(110, 140, 170, 0.7)'
    c.lineWidth = 0.8
    for (let i = 0; i < 40; i++) {
      const y = fraction(scatter(i, 2) + time * (0.12 + 0.1 * scatter(i, 3))) * h
      const x = fraction(scatter(i, 1) + Math.sin(time * 2 + i) / 90) * w
      c.beginPath()
      c.arc(x, y, 1.5 + scatter(i, 4), 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
  }
  if (sky === 'wind' || sky === 'storm') {
    c.strokeStyle = 'rgba(255, 255, 255, 0.85)'
    c.lineWidth = 2
    for (let i = 0; i < 6; i++) {
      const x = fraction(scatter(i, 5) + time * (0.45 + 0.2 * scatter(i, 6))) * (w + 60) - 30
      const y = h * (0.1 + 0.55 * scatter(i, 7))
      c.beginPath()
      c.moveTo(x - 26, y)
      c.bezierCurveTo(x - 14, y - 4, x - 4, y + 4, x + 6, y)
      c.stroke()
    }
  }
  c.restore()
}

/** אותו אירוע, במזג האוויר של הסיפור. בציור של גרף או בחלל אין לזה השפעה */
export function withSky(scene: Scene, sky: Sky): Scene {
  return {
    ...scene,
    sky,
    draw(c, view) {
      current = sky
      try {
        scene.draw(c, view)
      } finally {
        current = undefined
      }
      if (scene.graph) return
      // אירוע ארוך מוקרן בכשש שניות, וגם הגשם צריך לזוז בקצב של צפייה
      weather(c, sky, view.w, view.h, scene.duration <= 10 ? view.t : (view.t * 6) / scene.duration)
    },
  }
}
