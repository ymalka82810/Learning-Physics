/** התגובות המהירות, כמו בוואטסאפ */
export const QUICK = ['👍', '❤️', '😂', '😮', '😢', '🙏']

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('he', { granularity: 'grapheme' }) : null
const EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3)/u

const split = (text: string) => (segmenter ? [...segmenter.segment(text)].map((s) => s.segment) : [])

/** האימוג'י הראשון בטקסט, שלם עם גוון וצירופים. null כשאין */
export const firstEmoji = (text: string) => split(text).find((part) => EMOJI.test(part)) ?? null

/** כמה אימוג'ים יש בהודעה שאין בה שום דבר אחר, עד שלושה. 0: הודעה רגילה */
export function emojiOnly(text: string): number {
  const wanted = text.trim()
  if (!segmenter || !wanted || wanted.length > 40) return 0
  const parts = split(wanted).filter((s) => s.trim() !== '')
  return parts.length <= 3 && parts.every((p) => EMOJI.test(p)) ? parts.length : 0
}
