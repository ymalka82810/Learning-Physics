import type { Shot } from '../../src/engine/film/shots'
import type { Numbers } from '../../src/questions/types'

/** מה קורה לפי התשובה a, בשאלה עם המספרים n. עם התשובה הנכונה זה מה שקורה באמת */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Clip = (n: any, a: number) => Shot
/** לפי התבנית ולפי מזהה הסעיף */
export type Clips = Record<string, Record<string, Clip>>
export type { Numbers }
