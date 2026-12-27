import { createContext } from 'react'
import { parseAnswer } from '../questions/engine'
import type { Choice } from '../questions/types'

/** תוצאה מסעיף קודם באותה שאלה, שאפשר להכניס לתרגיל בלחיצה */
export interface Found {
  /** אות הסעיף */
  letter: string
  name: string
  value: number
  unit: string
}

/**
 * מה שהמחשבון מציע. מי שממלא אותו אחראי שיהיה שם רק מה שהתלמיד כבר רואה:
 * במטלה ובמבחן התשובות שלו עצמו, ובמפה ובתרגול התוצאות שכבר נחשפו.
 */
export const FoundContext = createContext<Found[]>([])

/** בתשובה לבחירה שכתובה במילים, המספר הוא רק מקומה ברשימה, ואין מה לחשב איתו */
export const isQuantity = (choices: Choice[] | undefined) => !choices || choices.every((c) => parseAnswer(c.label) !== null)
