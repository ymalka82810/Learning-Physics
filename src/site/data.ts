import { collection, doc, getDoc, getDocs, type Timestamp } from 'firebase/firestore'
import { readRole } from '../account/session'
import { db } from '../shared/firebase'
import { DEMO_CLASS } from '../shared/owner'
import type { Role, SavedRole } from '../shared/types'
import { siteStats, type ClassInfoForSite, type Group } from './stats'

/** מה שמנהל האתר רואה: הכיתות, מי מלמד, והמספרים הכלליים של כל כיתה. לא תלמידים */
export async function loadSite() {
  const [found, roles] = await Promise.all([getDocs(collection(db, 'classes')), getDocs(collection(db, 'roles'))])
  const classes: ClassInfoForSite[] = found.docs
    .filter((c) => c.id !== DEMO_CLASS)
    .map((c) => ({
      id: c.id,
      name: c.data().name as string,
      teacher: c.data().teacher as string | undefined,
      createdAt: (c.data().createdAt as Timestamp | undefined)?.toMillis() ?? Date.now(),
    }))
    .sort((a, b) => a.createdAt - b.createdAt)
  const summaries = await Promise.all(
    classes.map(async (c) => [c.id, (await getDoc(doc(db, 'classes', c.id, 'summary', 'stats'))).data() as Group | undefined] as const),
  )
  const byUid = new Map<string, Role>()
  for (const d of roles.docs) {
    const role = readRole(d.data() as SavedRole)
    if (role) byUid.set(d.id, role)
  }
  return siteStats(classes, new Map(summaries.filter((s): s is [string, Group] => !!s[1])), byUid)
}
