/** התגובות המהירות, כמו בוואטסאפ */
export const QUICK = ['👍', '❤️', '😂', '😮', '😢', '🙏']

const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('he', { granularity: 'grapheme' }) : null
const EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3)/u

const split = (text: string) => (segmenter ? [...segmenter.segment(text)].map((s) => s.segment) : [])

/** כמה אימוג'ים יש בהודעה שאין בה שום דבר אחר, עד שלושה. 0: הודעה רגילה */
export function emojiOnly(text: string): number {
  const wanted = text.trim()
  if (!segmenter || !wanted || wanted.length > 40) return 0
  const parts = split(wanted).filter((s) => s.trim() !== '')
  return parts.length <= 3 && parts.every((p) => EMOJI.test(p)) ? parts.length : 0
}

export interface Entry {
  emoji: string
  /** מילים לחיפוש, בעברית */
  words: string
}
export interface Group {
  icon: string
  title: string
  list: Entry[]
}

/** הרשימה השמורה ב־emojiData.ts */
export const toEntries = (list: string): Entry[] =>
  list.split('|').map((item) => {
    const space = item.indexOf(' ')
    return space < 0 ? { emoji: item, words: '' } : { emoji: item.slice(0, space), words: item.slice(space + 1) }
  })

export function searchEmojis(groups: Group[], query: string): Entry[] {
  const wanted = query.trim()
  return groups.flatMap((g) => g.list).filter((e) => e.words.includes(wanted) || e.emoji === wanted)
}

/** גובה משוער של קטגוריה, בשביל לגלול אליה לפני שהיא צוירה: כותרת, ושורות של שמונה */
export const sectionHeight = (count: number) => 30 + Math.ceil(count / 8) * 44
