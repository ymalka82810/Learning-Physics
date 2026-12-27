import type { ThingName } from '../../src/engine/things'

/**
 * מה מצויר ליד שאלה: כל מה שהשאלה מזכירה בשמו.
 * הציור מראה רק את המצב שמתואר, ולא את התשובה.
 */
export interface Piece {
  thing: ThingName
  /** מקום לרוחב הציור, 0 עד 1 */
  x: number
  /** כמה פיקסלים מעל הקרקע */
  up?: number
  scale?: number
  /** פונה שמאלה */
  left?: boolean
}

export interface Picture {
  pieces: Piece[]
  /** מדרון שיורד ימינה, והחפצים עומדים עליו. up נמדד ממנו */
  slope?: boolean
  /** קווים: כבל, חבל או מוט. [x1, up1, x2, up2] */
  lines?: [number, number, number, number][]
  /** גלגלת במקום [x, up] */
  wheel?: [number, number]
  /** קרקע של קרח או מים */
  ground?: 'ice' | 'water'
}

const p = (thing: ThingName, x: number, more: Omit<Piece, 'thing' | 'x'> = {}): Piece => ({ thing, x, ...more })
const one = (thing: ThingName, more: Omit<Picture, 'pieces'> = {}): Picture => ({ pieces: [p(thing, 0.5, { scale: 1.4 })], ...more })
const onSlope = (thing: ThingName): Picture => ({ slope: true, pieces: [p(thing, 0.45, { scale: 1.2 })] })
/** אדם על מצוק או מגדל, ומה שנזרק ממנו */
const fromTower = (thing: ThingName): Picture => ({ pieces: [p('building', 0.2, { scale: 1.6 }), p('person', 0.2, { up: 112 }), p(thing, 0.38, { up: 105 })] })
const fromCliff = (thing: ThingName): Picture => ({ pieces: [p('cliff', 0.14), p('person', 0.16, { up: 100 }), p(thing, 0.34, { up: 95 })] })
const twoWeights: Picture = { wheel: [0.5, 130], lines: [[0.45, 130, 0.45, 70], [0.55, 130, 0.55, 40]], pieces: [p('weight', 0.45, { up: 46 }), p('weight', 0.55, { up: 16 })] }
const bookOnTable: Picture = { pieces: [p('table', 0.5), p('book', 0.5, { up: 40 })] }
const pulledCrate: Picture = { lines: [[0.45, 20, 0.72, 26]], pieces: [p('crate', 0.4), p('person', 0.74)] }
const hangingLamp: Picture = { lines: [[0.25, 150, 0.75, 150], [0.5, 150, 0.5, 96]], pieces: [p('lamp', 0.5, { up: 70 })] }
const thrownBall: Picture = { pieces: [p('person', 0.4), p('ball', 0.47, { up: 90 })] }

export const PICTURES: Record<string, Picture> = {
  'intuition-drop': { pieces: [p('person', 0.25, { up: 0 }), p('hammer', 0.45, { up: 110 }), p('coin', 0.62, { up: 116 })] },
  'intuition-truck': { pieces: [p('truck', 0.34), p('car', 0.68, { left: true })] },
  'intuition-slow': one('car'),
  'intuition-glide': one('puck', { ground: 'ice' }),
  'intuition-top': thrownBall,
  'intuition-bullet': { pieces: [p('person', 0.3), p('ball', 0.4, { up: 90 }), p('ball', 0.55, { up: 90 })] },
  'diagrams-rest': bookOnTable,
  'diagrams-pull': pulledCrate,
  'diagrams-thrown': thrownBall,
  'diagrams-slide': one('crate'),
  'diagrams-lamp': hangingLamp,
  'diagrams-slope': onSlope('crate'),
  'reading-rest': one('car'),
  'reading-stop': one('car'),
  'reading-smooth': one('crate', { ground: 'ice' }),
  'reading-constant': pulledCrate,
  'reading-horizontal': fromTower('stone'),
  'formula-no-time': one('car'),
  'formula-constant': one('car'),
  'formula-normal': onSlope('crate'),
  'formula-friction': { pieces: [p('person', 0.4), p('crate', 0.52)] },
  'formula-average': one('car'),
  'signs-up': thrownBall,
  'signs-back': one('person'),
  'signs-meaning': one('car', { }),
  'signs-components': onSlope('box'),
  'signs-reverse': { lines: [[0.25, 20, 0.75, 20]], pieces: [p('crate', 0.5), p('person', 0.22), p('person', 0.78)] },
  'math-double': one('car'),
  'check-walker': one('person'),
  'check-slope': onSlope('crate'),
  'check-limit': twoWeights,
  'check-normal': { pieces: [p('person', 0.38), p('crate', 0.52)] },
  'spot-brake': one('truck'),
  'spot-friction': pulledCrate,
  'spot-fall': fromTower('stone'),
  'spot-weight': one('person'),
  'spot-average': one('car'),
  'spot-throw': fromCliff('stone'),
  'order-friction': pulledCrate,
  'order-impact': fromTower('stone'),
  'order-throw': fromCliff('stone'),
  'order-meeting': { pieces: [p('car', 0.2), p('car', 0.8, { left: true })] },
  'order-elevator': { lines: [[0.36, 0, 0.36, 90], [0.64, 0, 0.64, 90], [0.36, 90, 0.64, 90], [0.5, 90, 0.5, 150]], pieces: [p('person', 0.5, { scale: 1.2 })] },
  'draw-stop': one('bike'),
  'draw-back': one('person'),
  'draw-trip': one('motorcycle'),
  'draw-fall': fromTower('stone'),
  'draw-square': one('car'),

  'race-halves': { pieces: [p('truck', 0.3), p('truck', 0.68)] },
  'race-return': { pieces: [p('house', 0.15), p('car', 0.55)] },
  'race-meet': { pieces: [p('car', 0.2), p('car', 0.8, { left: true })] },
  'gg-hill': one('car'),
  'gg-cross': { pieces: [p('car', 0.35), p('car', 0.65)] },
  'gg-negative': one('car'),
  'tower-feather': { pieces: [p('feather', 0.4, { up: 70, scale: 1.6 }), p('stone', 0.6, { up: 70, scale: 1.6 })] },
  'tower-distance': fromTower('stone'),
  'tower-air': { pieces: [p('ball', 0.5, { up: 80, scale: 1.6 })] },
  'drop-under': { pieces: [p('helicopter', 0.5, { up: 100, scale: 1.3 }), p('parcel', 0.5, { up: 50, scale: 1.4 })] },
  'drop-faster': fromCliff('stone'),
  'drop-speed': fromCliff('stone'),
  'ice-string': { ground: 'ice', lines: [[0.35, 10, 0.62, 10]], pieces: [p('stone', 0.64, { scale: 1.5 })] },
  'ice-passenger': { pieces: [p('car', 0.5, { scale: 1.8 }), p('bag', 0.47, { up: 34, scale: 0.6 })] },
  'ice-puck': one('crate', { ground: 'ice' }),
  'rope-win': { lines: [[0.2, 26, 0.8, 26]], pieces: [p('person', 0.18), p('person', 0.28), p('person', 0.72), p('person', 0.82)] },
  'rope-pair': bookOnTable,
  'rope-jump': { ground: 'water', pieces: [p('boat', 0.35), p('person', 0.35, { up: 18 }), p('dock', 0.72, { scale: 1.2 })] },
  'loop-bucket': one('bucket'),
  'loop-weight': one('cart'),
  'loop-mass': { pieces: [p('cart', 0.35), p('cart', 0.65, { scale: 1.4 })] },
  'wheel-cut': one('ball'),
  'wheel-force': one('car'),
  'wheel-speed': one('child'),
  'brake-walk': one('person'),
  'brake-heavy': { slope: true, pieces: [p('crate', 0.3), p('crate', 0.62)] },
  'brake-parked': onSlope('crate'),
  'road-units': one('truck'),
  'road-alone': one('truck'),
  'road-meet': { pieces: [p('truck', 0.25), p('ambulance', 0.75, { left: true })] },
  'road-place': { pieces: [p('house', 0.1), p('truck', 0.4), p('ambulance', 0.75, { left: true })] },
  'storm-brake': one('truck'),
  'storm-reaction': one('truck'),
  'storm-drop': fromCliff('stone'),
  'storm-throw': fromCliff('parcel'),
  'sled-net': one('sled', { ground: 'ice' }),
  'sled-acceleration': one('sled', { ground: 'ice' }),
  'sled-speed': one('sled', { ground: 'ice' }),
  'sled-rope': one('sled', { ground: 'ice' }),
  'unload-normal': one('crate'),
  'unload-friction': one('crate'),
  'unload-acceleration': one('crate'),
  'unload-ramp': onSlope('crate'),
}

/** שאלות שלא מזכירות שום דבר שאפשר לצייר */
export const ABSTRACT = ['math-time', 'math-square', 'math-units', 'math-angle', 'check-units']
