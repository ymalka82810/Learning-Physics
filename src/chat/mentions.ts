/**
 * תיוג בצ'אט הכיתתי. בהודעה נשמרת מפה ממזהה לשם, ובטקסט כתוב @ ואחריו השם.
 * שני מפתחות אינם מזהים של אדם: teacher הוא כל מורי הכיתה, ו־all כל התלמידים (רק מורה מתייג כך).
 */
export type Mentions = Record<string, string>

export const TEACHER = 'teacher'
export const ALL = 'all'
/** אותו מספר מופיע ב־firestore.rules */
export const MOST_MENTIONS = 20

export interface Candidate {
  id: string
  name: string
}

/** את מי אפשר לתייג: מורה את כולם ביחד או כל תלמיד, ותלמיד את המורה או חבר לכיתה */
export function candidates(students: { uid: string; name: string }[], me: string, asTeacher: boolean): Candidate[] {
  const group = asTeacher ? { id: ALL, name: 'כולם' } : { id: TEACHER, name: 'המורה' }
  return [group, ...students.filter((s) => s.uid !== me).map((s) => ({ id: s.uid, name: s.name }))]
}

/** מה שנכתב אחרי ה־@ שלפני הסמן, ואיפה ה־@. null כשלא באמצע תיוג. כתובת דואר אינה תיוג */
export function typing(text: string, caret: number): { from: number; query: string } | null {
  const found = /(^|\s)@([^@\n]{0,30})$/.exec(text.slice(0, caret))
  return found ? { from: found.index + found[1]!.length, query: found[2]! } : null
}

/** מי שהשם שלו, או מילה בתוכו, מתחיל במה שנכתב */
export function matching(all: Candidate[], query: string): Candidate[] {
  const wanted = query.toLocaleLowerCase()
  // ״המורה״ נמצא גם כשכותבים ״מורה״
  return all.filter(({ id, name }) => ` ${name.toLocaleLowerCase()}${id === TEACHER ? ' מורה' : ''}`.includes(` ${wanted}`))
}

/** אחרי בחירה: הטקסט החדש, ואיפה הסמן */
export function insert(text: string, from: number, caret: number, name: string): { text: string; caret: number } {
  const before = `${text.slice(0, from)}@${name} `
  return { text: before + text.slice(caret).replace(/^ /, ''), caret: before.length }
}

/** מתוך מה שנבחר, מי שעדיין כתוב בהודעה. undefined כשאין אף אחד */
export function stillThere(chosen: Mentions, text: string): Mentions | undefined {
  // השמות הארוכים קודם, כדי ש״@דנה כהן״ לא ייחשב גם ״@דנה״
  let rest = text
  const kept = Object.entries(chosen)
    .sort(([, a], [, b]) => b.length - a.length)
    .filter(([, name]) => rest.includes(`@${name}`) && ((rest = rest.split(`@${name}`).join(' ')), true))
  // שני אנשים עם אותו שם: ההופעה נספרה לראשון, ולכן מוסיפים את מי שנבחר ושמו זהה
  const names = new Set(kept.map(([, name]) => name))
  const found = Object.entries(chosen).filter(([, name]) => names.has(name))
  return found.length > 0 ? Object.fromEntries(found.slice(0, MOST_MENTIONS)) : undefined
}

/** מחלק טקסט לקטעים, ומסמן את אלה שהם תיוג */
export function splitMentions(text: string, mentions: Mentions | undefined): { text: string; mention: boolean }[] {
  const names = Object.values(mentions ?? {})
    .filter((name) => typeof name === 'string' && name !== '')
    .sort((a, b) => b.length - a.length)
    .map((name) => `@${name}`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (names.length === 0) return [{ text, mention: false }]
  return text
    .split(new RegExp(`(${names.join('|')})`))
    .map((part, i) => ({ text: part, mention: i % 2 === 1 }))
    .filter((part) => part.text !== '')
}

/** האם תייגו אותי. מורה מתויג כ״המורה״, ותלמיד בשמו או ב״כולם״ */
export const mentionsMe = (mentions: Mentions | undefined, me: string, asTeacher: boolean) =>
  mentions !== undefined && (asTeacher ? TEACHER in mentions : me in mentions || ALL in mentions)
