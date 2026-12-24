import { collection, getDocs } from 'firebase/firestore'
import { readRole } from '../account/session'
import { loadClasses, loadStudents } from '../admin/data'
import { db } from '../shared/firebase'
import { OWNER_UID } from '../shared/owner'
import type { JoinRequest, Role, SavedRole } from '../shared/types'
import { siteStats } from './stats'

/** כל מה שצריך לסטטיסטיקות של האתר. רק מנהל האתר מורשה לקרוא את זה */
export async function loadSite() {
  const head: Role = { role: 'head' }
  const [classes, members, roles, requests] = await Promise.all([
    loadClasses(head),
    loadStudents(head),
    getDocs(collection(db, 'roles')),
    getDocs(collection(db, 'joinRequests')),
  ])
  const byUid = new Map<string, Role>([[OWNER_UID, head]])
  for (const d of roles.docs) {
    const role = readRole(d.data() as SavedRole)
    if (role) byUid.set(d.id, role)
  }
  return siteStats(classes, members, byUid, requests.docs.map((d) => d.data() as JoinRequest), Date.now())
}
