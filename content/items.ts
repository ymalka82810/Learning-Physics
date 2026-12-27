/** הכלים שמופיעים בשאלות. לכל סוג אפשר לבחור סקין אחד. */
export type VehicleKind = 'train' | 'sled' | 'car' | 'truck' | 'bus' | 'plane' | 'launcher' | 'ball' | 'elevator' | 'box' | 'bike' | 'motorcycle' | 'scooter' | 'boat' | 'rocket'

export const KIND_NAMES: Record<VehicleKind, string> = {
  train: 'רכבת',
  sled: 'מזחלת',
  car: 'מכונית',
  truck: 'משאית',
  bus: 'אוטובוס',
  plane: 'מטוס',
  launcher: 'כלי שיגור',
  ball: 'גוף נופל',
  elevator: 'מעלית',
  box: 'מטען',
  bike: 'אופניים',
  motorcycle: 'אופנוע',
  scooter: 'קורקינט',
  boat: 'סירה',
  rocket: 'רקטה',
}

/** כשיש בשאלה שני כלים, הטקסט קורא להם לפי הצבע. לכן לכל סקין כזה יש תמונה אדומה ותמונה כחולה. */
export type Variant = 'red' | 'blue' | 'plain'

/** רמות הסקין לפי הסדר. הראשונה היא הסקין כמו שקיבלו אותו, ובאחרות אותו כלי עשוי מחומר אחר */
export const TIER_NAMES = ['רגיל', 'ארד', 'כסף', 'זהב', 'אמרלד', 'פלטינה', 'יהלום'] as const
export type Tier = 1 | 2 | 3 | 4 | 5 | 6 | 7
export const tierName = (tier: Tier) => TIER_NAMES[tier - 1]!

/** לכל תמונה יש גם גרסאות לרמות 2 עד 7, באותו שם עם ‎-2 עד ‎-7 */
export const tierImage = (path: string, tier: Tier) => (tier === 1 ? path : path.replace('.webp', `-${tier}.webp`))

/** סקין שמקבלים בהתקדמות. הוא משנה איך הכלי נראה, ולא את הפיזיקה או את המספרים. */
export interface Item {
  /** נשמר במסד הנתונים, ולכן לא משנים אותו אחרי שפורסם */
  id: string
  kind: VehicleKind
  name: string
  /** תת הנושא שנותן את הסקין. null כשהוא עוד לא קיים באפליקציה */
  subtopicId: string | null
  /** עוד תתי נושאים שמקדמים את אותו סקין. התשובות הנכונות בכולם נספרות יחד */
  also?: readonly string[]
  /** שם הנושא, כשהוא עוד לא קיים */
  comingWith?: string
  /** קבצים מ־public. איך מכינים אותם: docs/SKINS.md */
  images?: Partial<Record<Variant, string>>
  /** סקין מיוחד: מזהה המסגרת שמגיעה איתו (content/frames.ts), על סט שלם או על גביע העולם, או class:N על יעד של המטע הכיתתי. אין לו רמות */
  special?: string
}

export const items: Item[] = [
  {
    id: 'steam-train',
    kind: 'train',
    name: 'קטר קיטור',
    subtopicId: 'velocity-4',
    images: { red: 'skins/steam-train-red.webp', blue: 'skins/steam-train-blue.webp' },
  },
  {
    id: 'treasure-sled',
    kind: 'sled',
    name: 'מזחלת אוצר',
    subtopicId: 'newton-4',
    also: ['newton-1', 'newton-2'],
    images: { plain: 'skins/treasure-sled.webp' },
  },
  {
    id: 'race-car',
    kind: 'car',
    name: 'מכונית מרוץ',
    subtopicId: 'velocity-2',
    also: ['circle-3', 'circle-4'],
    images: { plain: 'skins/race-car.webp' },
  },
  {
    id: 'fire-truck',
    kind: 'truck',
    name: 'משאית כיבוי',
    subtopicId: 'velocity-7',
    images: { plain: 'skins/fire-truck.webp' },
  },
  { id: 'double-decker', kind: 'bus', name: 'אוטובוס קומותיים', subtopicId: 'velocity-5', images: { plain: 'skins/double-decker.webp' } },
  { id: 'biplane', kind: 'plane', name: 'מטוס דו־כנפי', subtopicId: 'fall-2', images: { plain: 'skins/biplane.webp' } },
  { id: 'bow', kind: 'launcher', name: 'חץ וקשת', subtopicId: 'fall-3', images: { plain: 'skins/bow.webp' } },
  { id: 'ball', kind: 'ball', name: 'כדור משחק', subtopicId: 'fall-1', also: ['circle-2', 'circle-5'], images: { plain: 'skins/ball.webp' } },
  { id: 'elevator', kind: 'elevator', name: 'מעלית ישנה', subtopicId: 'newton-5', images: { plain: 'skins/elevator.webp' } },
  { id: 'crate', kind: 'box', name: 'ארגז עץ', subtopicId: 'newton-8', also: ['newton-9', 'newton-10', 'newton-11', 'newton-12'], images: { plain: 'skins/crate.webp' } },
  { id: 'cart', kind: 'box', name: 'עגלת משלוחים', subtopicId: 'newton-13', also: ['newton-7'], images: { plain: 'skins/cart.webp' } },
  { id: 'city-bike', kind: 'bike', name: 'אופני דואר', subtopicId: 'velocity-1', also: ['units-1', 'circle-1'], images: { plain: 'skins/city-bike.webp' } },
  { id: 'kick-scooter', kind: 'scooter', name: 'קורקינט חשמלי', subtopicId: 'velocity-3', images: { plain: 'skins/kick-scooter.webp' } },
  { id: 'vintage-motorcycle', kind: 'motorcycle', name: 'אופנוע ישן', subtopicId: 'velocity-6', images: { plain: 'skins/vintage-motorcycle.webp' } },
  { id: 'tugboat', kind: 'boat', name: 'ספינת גרר', subtopicId: 'newton-6', images: { plain: 'skins/tugboat.webp' } },
  { id: 'space-rocket', kind: 'rocket', name: 'רקטת חלל', subtopicId: 'newton-3', images: { plain: 'skins/space-rocket.webp' } },
]

/** סקינים שאי אפשר לקבל בתרגול: אחד לכל סט שלם של מדען, ואחד לגביע העולם. בלי רמות ובלי נקודות */
export const specialItems: Item[] = [
  { id: 'archimedes-ship', kind: 'boat', name: 'הספינה של ארכימדס', subtopicId: null, special: 'set-archimedes', images: { plain: 'skins/archimedes-ship.webp' } },
  { id: 'pythagoras-lyre', kind: 'launcher', name: 'הנבל של פיתגורס', subtopicId: null, special: 'set-pythagoras', images: { plain: 'skins/pythagoras-lyre.webp' } },
  { id: 'descartes-box', kind: 'box', name: 'תיבת הצירים של דקארט', subtopicId: null, special: 'set-descartes', images: { plain: 'skins/descartes-box.webp' } },
  { id: 'galileo-planet', kind: 'ball', name: 'כוכב הלכת של גלילאו', subtopicId: null, special: 'set-galileo', images: { plain: 'skins/galileo-planet.webp' } },
  { id: 'newton-apple', kind: 'ball', name: 'התפוח של ניוטון', subtopicId: null, special: 'set-newton', images: { plain: 'skins/newton-apple.webp' } },
  { id: 'amontons-sled', kind: 'sled', name: 'מזחלת הלבנים של אמונטון', subtopicId: null, special: 'set-amontons', images: { plain: 'skins/amontons-sled.webp' } },
  { id: 'huygens-clock', kind: 'box', name: 'שעון המטוטלת של הויגנס', subtopicId: null, special: 'set-huygens', images: { plain: 'skins/huygens-clock.webp' } },
  { id: 'apple-cart', kind: 'box', name: 'עגלת התפוחים', subtopicId: null, special: 'class:5', images: { plain: 'skins/apple-cart.webp' } },
  { id: 'observatory-express', kind: 'train', name: 'קטר המצפה', subtopicId: null, special: 'world-motion', images: { red: 'skins/observatory-express-red.webp', blue: 'skins/observatory-express-blue.webp' } },
]

export const findItem = (id: string) => items.find((i) => i.id === id) ?? specialItems.find((i) => i.id === id)

/** התמונה של הסקין ברמה הזאת. לסקין מיוחד יש רק אחת */
export const imageAt = (item: Item, path: string, tier: Tier) => (item.special ? path : tierImage(path, tier))

/** צבע מיוחד מותר רק בכלי בלי גרסה אדומה וכחולה, כי שם השאלה קוראת לכלי לפי הצבע */
export const canPaint = (item: Item) => !item.special && !item.images?.red

/** תתי הנושאים שמקדמים את הסקין. הראשון הוא זה שעל שמו */
export const sourcesOf = (item: Item): string[] => (item.subtopicId ? [item.subtopicId, ...(item.also ?? [])] : [])
