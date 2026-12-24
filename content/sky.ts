import type { Sky } from '../src/engine/sky'

/*
 * מזג האוויר בשלבים שהסיפור שלהם מתאר אותו. שלב שלא כתוב כאן הוא יום בהיר.
 * כשמוסיפים שלב שבאירוע שלו יש גשם, רוח, שלג או חושך, מוסיפים אותו כאן.
 */
export const skies: Record<string, Sky> = {
  'velocity-1-path': 'storm',
  'velocity-5-from-rest': 'clouds',
  'velocity-5-overtake': 'storm',
  'velocity-5-tree': 'storm',
  'velocity-5-two-stages': 'wind',
  'velocity-7-start': 'drizzle',
  'velocity-7-brake': 'rain',
  'velocity-7-cover': 'drizzle',
  'fall-1-impact': 'wind',
  'fall-2-later': 'dusk',
  'newton-1-three': 'wind',
  'newton-1-corner': 'rain',
  'newton-3-glide': 'snow',
  'newton-3-balance': 'wind',
  'newton-4-acceleration': 'snow',
  'newton-4-net-force': 'snow',
  'newton-4-pull': 'dusk',
  'newton-4-two-pulls': 'snow',
  'newton-6-skaters': 'snow',
  'newton-6-ratio': 'clouds',
  'newton-9-smooth': 'snow',
  'newton-11-pull': 'snow',
  'newton-12-hold-and-release': 'snow',
  'newton-13-rough': 'clouds',
  'velocity-5-gust': 'wind',
  'velocity-6-tachograph': 'storm',
  'velocity-7-bridge': 'rain',
  'fall-1-lookout': 'clouds',
  'fall-3-cliff-sack': 'storm',
  'newton-4-headwind': 'snow',
  'newton-8-ice-road': 'snow',
  'newton-9-yard': 'snow',
}
