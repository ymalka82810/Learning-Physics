import type { Time } from '../shared/types'

export const when = (t: Time) => t?.toDate().toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }) ?? 'עכשיו'
