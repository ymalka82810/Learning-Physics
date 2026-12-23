/** הדפים על האתר עצמו. פתוחים לכולם, גם לפני הכניסה. */
export const INFO = { about: 'אודות', privacy: 'פרטיות', terms: 'תנאי שימוש' } as const
export type InfoId = keyof typeof INFO

export const isInfo = (page: string | undefined): page is InfoId => page !== undefined && Object.hasOwn(INFO, page)
