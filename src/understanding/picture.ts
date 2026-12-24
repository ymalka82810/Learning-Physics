import { drawLandscape, INK, type Scene } from '../engine/scene'
import { drawThing } from '../engine/things'
import type { Picture } from '../../content/understanding/pictures'

/** ציור עומד של המצב שהשאלה מתארת */
export function pictureScene(picture: Picture, label: string): Scene {
  return {
    duration: 0,
    revealUntil: 0,
    label,
    draw(c, { w, h, skins }) {
      const ground = h - 30
      drawLandscape(c, w, h, ground)
      if (picture.ground) {
        c.fillStyle = picture.ground === 'ice' ? '#dff1f8' : '#4a9bd4'
        c.fillRect(0, ground, w, h - ground)
      }
      // במדרון הגובה של כל נקודה תלוי במקום שלה לרוחב
      const top = ground - h * 0.55
      const surface = (x: number) => (picture.slope ? top + (ground - top) * x : ground)
      const angle = picture.slope ? Math.atan2(ground - top, w) : 0
      if (picture.slope) {
        c.fillStyle = '#b98b46'
        c.beginPath()
        c.moveTo(0, top)
        c.lineTo(w, ground)
        c.lineTo(0, ground)
        c.fill()
      }
      c.strokeStyle = INK
      c.lineWidth = 2
      for (const [x1, up1, x2, up2] of picture.lines ?? []) {
        c.beginPath()
        c.moveTo(x1 * w, surface(x1) - up1)
        c.lineTo(x2 * w, surface(x2) - up2)
        c.stroke()
      }
      if (picture.wheel) {
        const [x, up] = picture.wheel
        c.beginPath()
        c.arc(x * w, ground - up, w * 0.05, 0, Math.PI * 2)
        c.stroke()
      }
      for (const piece of picture.pieces) {
        c.save()
        c.translate(piece.x * w, surface(piece.x) - (piece.up ?? 0))
        c.rotate(angle)
        if (piece.left) c.scale(-1, 1)
        drawThing(c, piece.thing, 0, 0, skins, piece.scale ?? 1)
        c.restore()
      }
    },
  }
}
