/** כמה זמן תמונות והקלטות נשמרות. אותו מספר מופיע ב־firestore.rules */
export const KEEP_DAYS = 14

/** at חסר בהודעה שעוד בדרך */
export const isExpired = (kind: string, at: number | undefined, now = Date.now()) =>
  (kind === 'image' || kind === 'voice') && at !== undefined && now - at > KEEP_DAYS * 86_400_000
