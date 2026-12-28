import { drawLandscape, INK, label, type Scene } from '../../src/engine/scene'
import { fallDistance } from '../../src/physics/flight'
import type { Guess } from '../../src/story/mission'

/** שאלת ניחוש מפתיעה שפותחת נושא: מתחייבים לתשובה, רואים מה קורה, ורק אז ההסבר והנוסחה */
export interface Opener extends Guess {
  /** מה רואים אחרי הניחוש. why הוא ההסבר לזה */
  scene: () => Scene
  /** מה קורה כשלא מזניחים את מה שהשאלה הזניחה */
  really: string
  /** הנוסחה שמסכמת את מה שראו */
  formula: { math: string; text: string }
}

/** משך הנפילה בהדגמה, בשניות */
export const DROP_SECONDS = 2

/** שני כדורים באותו גודל ובמסות שונות, שנופלים זה ליד זה */
function twoBalls(): Scene {
  const height = fallDistance(DROP_SECONDS)
  const balls = [
    { at: 0.34, mass: '1 kg', fill: '#e2452b', edge: '#6e1f12' },
    { at: 0.66, mass: '10 kg', fill: '#5b6774', edge: '#1f2730' },
  ]
  return {
    duration: DROP_SECONDS,
    revealUntil: 0,
    label: 'שני כדורים באותו גודל, של 1 ושל 10 קילוגרם, משוחררים יחד מאותו גובה',
    draw(c, { w, h, t }) {
      const ground = h - 24
      const top = 48
      const radius = 12
      drawLandscape(c, w, h, ground)
      const y = (time: number) => top + ((ground - radius - top) * fallDistance(time)) / height
      c.strokeStyle = INK
      c.lineWidth = 1.5
      c.setLineDash([5, 4])
      c.beginPath()
      c.moveTo(w * 0.18, y(0) + radius)
      c.lineTo(w * 0.82, y(0) + radius)
      c.stroke()
      c.setLineDash([])
      for (const ball of balls) {
        const x = w * ball.at
        // סימן כל רבע שנייה, כדי לראות שהשניים מתקדמים יחד ומאיצים
        c.fillStyle = INK
        for (let time = 0.25; time <= t; time += 0.25) {
          c.beginPath()
          c.arc(x - radius - 7, y(time), 2.5, 0, Math.PI * 2)
          c.fill()
        }
        c.fillStyle = ball.fill
        c.strokeStyle = ball.edge
        c.lineWidth = 2
        c.beginPath()
        c.arc(x, y(t), radius, 0, Math.PI * 2)
        c.fill()
        c.stroke()
        label(c, ball.mass, x + radius + 6, y(t) + 5, INK, 'left')
      }
    },
  }
}

/** לפי תת נושא. בינתיים רק בנפילה חופשית, כדי לנסות */
export const openers: Record<string, Opener> = {
  'fall-1': {
    ask: 'שני כדורים באותו גודל, אחד במסה של \u20661 kg\u2069 והשני של \u206610 kg\u2069. משחררים אותם ממנוחה, מאותו גובה ובאותו רגע. התנגדות האוויר זניחה. איזה כדור יגיע ראשון לקרקע?',
    options: ['הכבד, פי 10 יותר מהר', 'הכבד, קצת לפני הקל', 'שניהם יחד', 'הקל'],
    right: 2,
    why: 'שניהם נופלים בדיוק יחד. כוח הכובד על הכדור הכבד גדול פי 10, אבל גם קשה פי 10 להאיץ אותו, ולכן התאוצה של שניהם זהה: g.',
    really:
      'ובאוויר אמיתי? הכדור הכבד מגיע קצת לפני הקל, כי התנגדות האוויר מאטה את הקל יותר. בכדורי מתכת ובגובה של כמה מטרים ההבדל קטן מאוד. נוצה, שהיא קלה ורחבה, נשארת הרבה מאחור.',
    formula: { math: 'h = (g · t²) / 2', text: 'בנוסחה של הנפילה אין מסה: בזמן שווה שני הכדורים עוברים אותה דרך.' },
    scene: twoBalls,
  },
}
