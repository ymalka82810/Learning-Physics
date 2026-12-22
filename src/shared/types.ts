import type { Timestamp } from 'firebase/firestore'

/** null בתאריך פירושו שהשמירה עוד לא הגיעה לשרת */
export type Time = Timestamp | null

export type Role = { role: 'head' } | { role: 'class'; classId: string }

export interface SubtopicProgress {
  answered: number
  correct: number
  /** עשר התשובות האחרונות, למשל "1101". האחרונה מימין. */
  recent: string
}

export interface Profile {
  name: string
  email: string
  photo: string | null
  classId: string | null
  joinCode: string | null
  progress: Record<string, SubtopicProgress>
  lastPractice: { subtopicId: string; difficulty: string } | null
  createdAt: Time
  lastActive: Time
}

export type InquiryType = 'mistake' | 'physics' | 'bug' | 'idea'
export type InquiryStatus = 'new' | 'working' | 'answered'

export interface AttachedQuestion {
  templateId: string
  seed: number
  numbers: Record<string, number>
  text: string
  expected: number
  given: number | null
}

export interface Inquiry {
  id: string
  uid: string
  name: string
  classId: string | null
  type: InquiryType
  text: string
  status: InquiryStatus
  ownerSeen: boolean
  question: AttachedQuestion | null
  device: string | null
  createdAt: Time
  updatedAt: Time
}

export interface Reply {
  id: string
  uid: string
  name: string
  fromAdmin: boolean
  text: string
  at: Time
}
