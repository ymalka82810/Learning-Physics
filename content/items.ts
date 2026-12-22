/** הכלים שמופיעים בשאלות. לכל סוג אפשר לבחור סקין אחד. */
export type VehicleKind = 'train' | 'sled' | 'car' | 'truck' | 'launcher'

export const KIND_NAMES: Record<VehicleKind, string> = {
  train: 'רכבת',
  sled: 'מזחלת',
  car: 'מכונית',
  truck: 'משאית',
  launcher: 'כלי שיגור',
}

/** כשיש בשאלה שני כלים, הטקסט קורא להם לפי הצבע. לכן לכל סקין כזה יש תמונה אדומה ותמונה כחולה. */
export type Variant = 'red' | 'blue' | 'plain'

/** סקין שמקבלים בהתקדמות. הוא משנה איך הכלי נראה, ולא את הפיזיקה או את המספרים. */
export interface Item {
  /** נשמר במסד הנתונים, ולכן לא משנים אותו אחרי שפורסם */
  id: string
  kind: VehicleKind
  name: string
  /** תת הנושא שנותן את הסקין. null כשהוא עוד לא קיים באפליקציה */
  subtopicId: string | null
  /** שם הנושא, כשהוא עוד לא קיים */
  comingWith?: string
  /** קבצים מ־public. איך מכינים אותם: docs/SKINS.md */
  images?: Partial<Record<Variant, string>>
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
    images: { plain: 'skins/treasure-sled.webp' },
  },
  {
    id: 'race-car',
    kind: 'car',
    name: 'מכונית מרוץ',
    subtopicId: 'velocity-2',
    images: { plain: 'skins/race-car.webp' },
  },
  {
    id: 'fire-truck',
    kind: 'truck',
    name: 'משאית כיבוי',
    subtopicId: 'velocity-7',
    images: { plain: 'skins/fire-truck.webp' },
  },
  { id: 'bow', kind: 'launcher', name: 'חץ וקשת', subtopicId: null, comingWith: 'זריקה אופקית' },
]
