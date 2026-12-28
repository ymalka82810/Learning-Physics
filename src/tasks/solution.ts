import { Bytes, collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, updateDoc, where, type QueryConstraint } from 'firebase/firestore'
import { MAX_FILE, shrinkImage } from '../chat/files'
import { db } from '../shared/firebase'

/*
 * דף הפתרון שתלמיד מצרף למבחן או למטלה: תמונות של הדפים, או PDF. נשמר במסד הנתונים עצמו,
 * ב־classes/<כיתה>/solutions, בחתיכות של פחות ממגה. לכל תלמיד יש בכל עבודה מספר קבוע של מקומות,
 * והמזהה של חתיכה הוא <עבודה>_<תלמיד>_<מקום>, וכך כללי האבטחה מגבילים כמה אפשר להעלות.
 */
export interface SolutionKey {
  classId: string
  kind: 'exam' | 'task'
  work: string
  uid: string
}

/** אותם מספרים מופיעים ב־firestore.rules */
export const SLOTS = 30
const CHUNK = MAX_FILE
export const MAX_PDF = 9_000_000

interface Chunk {
  group: string
  part: number
  parts: number
  slot: string
  type: string
  order: number
  data: Bytes
}

/** קובץ אחד שהתלמיד צירף: תמונה של דף, או PDF */
export interface Page {
  group: string
  type: string
  order: number
  data: Uint8Array
  /** המקומות שהחתיכות שלו תופסות */
  slots: string[]
  /** ההעלאה נקטעה באמצע, ואי אפשר לפתוח את הקובץ */
  broken?: true
}

const solutionsOf = (classId: string) => collection(db, 'classes', classId, 'solutions')
const chunkRef = (key: SolutionKey, slot: string) => doc(solutionsOf(key.classId), `${key.work}_${key.uid}_${slot}`)

export function joinChunks(chunks: Chunk[]): Page[] {
  const groups = new Map<string, Chunk[]>()
  for (const chunk of chunks) groups.set(chunk.group, [...(groups.get(chunk.group) ?? []), chunk])
  return [...groups.values()]
    .map((list) => {
      list.sort((a, b) => a.part - b.part)
      const bytes = list.map((c) => c.data.toUint8Array())
      const data = new Uint8Array(bytes.reduce((n, b) => n + b.length, 0))
      bytes.reduce((at, b) => (data.set(b, at), at + b.length), 0)
      const { group, type, order, parts } = list[0]!
      return { group, type, order, data, slots: list.map((c) => c.slot), ...(list.length < parts && { broken: true as const }) }
    })
    .sort((a, b) => a.order - b.order || a.group.localeCompare(b.group))
}

export async function loadPages({ classId, work, uid }: SolutionKey) {
  const found = await getDocs(query(solutionsOf(classId), where('work', '==', work), where('uid', '==', uid)))
  return joinChunks(found.docs.map((d) => d.data() as Chunk))
}

export const isPdf = (file: { type: string; name: string }) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)

/** קובץ מוכן לשמירה: תמונה מוקטנת, ו־PDF כמו שהוא */
export async function readSource(file: File): Promise<{ type: string; data: Uint8Array }> {
  if (isPdf(file)) {
    if (file.size > MAX_PDF) throw new Error(`הקובץ ״${file.name}״ גדול מדי. אפשר להעלות PDF עד 9 מגה, או לצלם את הדפים.`)
    return { type: 'application/pdf', data: new Uint8Array(await file.arrayBuffer()) }
  }
  try {
    return (await shrinkImage(file)).file
  } catch {
    throw new Error(`לא הצלחנו לקרוא את ״${file.name}״. אפשר להעלות תמונה או PDF.`)
  }
}

export const freeSlots = (pages: Page[]) => {
  const used = new Set(pages.flatMap((p) => p.slots))
  return Array.from({ length: SLOTS }, (_, i) => String(i).padStart(2, '0')).filter((s) => !used.has(s))
}
export const chunksNeeded = (bytes: number) => Math.max(1, Math.ceil(bytes / CHUNK))

/** שומר קובץ אחד במקומות הפנויים. אם משהו נכשל, מה שכבר נשמר ממנו נמחק */
export async function addPage(key: SolutionKey, file: { type: string; data: Uint8Array }, order: number, free: string[]) {
  const parts = chunksNeeded(file.data.length)
  if (parts > free.length) throw new Error('אין מקום לעוד קבצים. מסירים קובץ ומנסים שוב.')
  const slots = free.slice(0, parts)
  const group = `${order}-${slots[0]}`
  try {
    for (const [part, slot] of slots.entries()) {
      const data = Bytes.fromUint8Array(file.data.slice(part * CHUNK, (part + 1) * CHUNK))
      await setDoc(chunkRef(key, slot), { uid: key.uid, work: key.work, kind: key.kind, slot, group, part, parts, type: file.type, order, data, at: serverTimestamp() })
    }
  } catch (e) {
    await Promise.all(slots.map((slot) => deleteDoc(chunkRef(key, slot)).catch(() => {})))
    throw e
  }
}

export async function removePage(key: SolutionKey, page: Page) {
  for (const slot of page.slots) await deleteDoc(chunkRef(key, slot))
}

export async function movePage(key: SolutionKey, page: Page, order: number) {
  for (const slot of page.slots) await updateDoc(chunkRef(key, slot), { order })
}

/** השם שהמורה ביקש: שם התלמיד, ״פתרון המבחן״ ומספר עמוד */
export const pageName = (student: string, kind: SolutionKey['kind'], n: number, type: string) =>
  `${student} - פתרון ${kind === 'exam' ? 'המבחן' : 'המטלה'} - עמוד ${n}.${type === 'application/pdf' ? 'pdf' : 'jpg'}`

/** מוחק את כל מה שמתאים: כשמוחקים מבחן או מטלה, או כשתלמיד מוחק את החשבון */
export async function deleteSolutions(classId: string, ...by: QueryConstraint[]) {
  for (const found of (await getDocs(query(solutionsOf(classId), ...by))).docs) await deleteDoc(found.ref)
}
