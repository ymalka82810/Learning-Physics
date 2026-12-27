import { WORLD_KEY } from './worlds'
import { scientists } from './scientists'

/** מסגרת מצוירת לתמונה (art/feats.py). המזהה נשמר בחשבון ובכרטיס בכיתה, ולכן לא משנים אותו */
export interface PictureFrame {
  id: string
  name: string
  how: string
  /** מסתובבת לאט */
  turns?: boolean
}

export const setFrame = (scientistId: string) => `set-${scientistId}`
export const WORLD_FRAME = `world-${WORLD_KEY}`
export const GOLD_FRAME = 'gold'
/** פרסי המטע הכיתתי: הראשונה משתדרגת לשנייה ביעד השלישי */
export const SPROUT_FRAME = 'grove-sprout'
export const TREE_FRAME = 'grove-tree'

const LOOK: Record<string, string> = {
  archimedes: 'הגלים של ארכימדס',
  pythagoras: 'המשולשים של פיתגורס',
  descartes: 'הצירים של דקארט',
  galileo: 'הירחים של גלילאו',
  newton: 'ענף התפוחים של ניוטון',
  amontons: 'הלבנים של אמונטון',
  huygens: 'טבעת השעונים של הויגנס',
}

export const pictureFrames: PictureFrame[] = [
  ...scientists.map((s) => ({ id: setFrame(s.id), name: LOOK[s.id] ?? s.name, how: `על הסט השלם של ${s.name}` })),
  { id: WORLD_FRAME, name: 'המסילה', how: 'על גביע העולם הראשון' },
  { id: SPROUT_FRAME, name: 'נבט', how: 'על היעד הראשון של המטע הכיתתי' },
  { id: TREE_FRAME, name: 'עץ פורח', how: 'על היעד השלישי של המטע הכיתתי' },
  { id: GOLD_FRAME, name: 'שמש הזהב', how: 'על מדליית זהב באחד ההישגים', turns: true },
]

/** הקובץ של מסגרת מצוירת */
export const frameImage = (id: string) => `awards/frame-${id.replace(/^set-/, '')}.webp`
