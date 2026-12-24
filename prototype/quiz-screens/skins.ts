/* בהדגמה אין תלמיד אמיתי, ולכן נותנים לו כמה סקינים לדוגמה. באתר אלה הסקינים שהתלמיד בחר */
import { items } from '../../content/items'
import type { Skins } from '../../src/engine/vehicles'
import car from '../../public/skins/race-car.webp?inline'
import crate from '../../public/skins/crate.webp?inline'
import truck from '../../public/skins/fire-truck.webp?inline'

for (const [id, data] of [['race-car', car], ['crate', crate], ['fire-truck', truck]] as const) items.find((i) => i.id === id)!.images = { plain: data }

export const SKINS: Skins = { car: { id: 'race-car', tier: 1 }, box: { id: 'crate', tier: 1 }, truck: { id: 'fire-truck', tier: 1 } }
