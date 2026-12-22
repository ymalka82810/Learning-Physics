import { useId } from 'react'
import { MAX_STARS } from './story'

const BODY = 'M0-6.5C-5.5-10-11-6.5-10.5 0C-10 6.5-5.5 11 0 9C5.5 11 10 6.5 10.5 0C11-6.5 5.5-10 0-6.5Z'
const LEAF = 'M1-8.5Q2.5-13.5 9-12.5Q7.5-7 1-8.5Z'
/** קו המתאר של התפוח והעלה יחד, בצורה אחת, כדי שלא יהיו בתבנית חיבורים ופסים */
const HOLLOW = 'M0-6.5C-5.5-10-11-6.5-10.5 0C-10 6.5-5.5 11 0 9C5.5 11 10 6.5 10.5 0C10.8-3.6 9.2-6.2 6.9-7.3Q8.6-9.4 9-12.5Q2.5-13.5 1-8.5Q0.8-7.4 0-6.5Z'
/** מלבן שמכסה את כל הציור */
const AREA = 'M-20-30h120v90h-120z'

/** לפי המקום בקשת: צהוב, אדום באמצע וירוק. בכל אחד: אור, צבע, צל וקו מתאר */
const COLORS = [
  { light: '#fff3a0', main: '#f6c21c', dark: '#b87700', line: '#6e4700' },
  { light: '#ff9c86', main: '#dc2f1f', dark: '#8a1009', line: '#560a05' },
  { light: '#d9f79a', main: '#6fbe2c', dark: '#2f7310', line: '#1d4a09' },
] as const

/**
 * באיזה סדר מתמלאים המקומות בקשת, כמו בפודיום: קודם הצהוב בצד, אחר כך הירוק בצד השני,
 * ורק בסוף האדום הגדול שבאמצע, שהוא החשוב מכולם.
 */
export const FILL_ORDER = [0, 2, 1] as const
/** כמה תפוחים צריך כדי שהמקום הזה יתמלא, פחות אחד */
export const rankOf = (place: number) => (FILL_ORDER as readonly number[]).indexOf(place)

/**
 * תבנית שקועה. כמה תפוחים שנוגעים זה בזה הם שקע אחד: העומק של כל אחד מתחבר לשל שכנו, ולא חותך אותו.
 * לכן כל שכבה מצוירת לכל הצורות יחד. places הם המיקומים של התפוחים שבשקע.
 */
function Mould({ places }: { places: string[] }) {
  const id = useId()
  const shapes = places.map((place) => <path key={place} d={HOLLOW} transform={place} />)
  return (
    <>
      <clipPath id={id}>{shapes}</clipPath>
      {/* השפה התחתונה של השקע תופסת אור */}
      <g transform="translate(0.5 1.1)" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.8">
        {shapes}
      </g>
      <g fill="none" stroke="#000" strokeWidth="1.4" opacity="0.55">
        {shapes}
      </g>
      {/* תחתית אטומה בצבע שמתחת. היא מכסה את הקווים שבתוך השקע, ונשאר קו מתאר רק מסביבו */}
      <g className="mould-base">{shapes}</g>
      <g clipPath={`url(#${id})`}>
        <path d={AREA} fillOpacity="0.3" />
        {/* הדופן העליונה מטילה פנימה צל רך: מה שבשקע, פחות אותו שקע כשהוא מוזז למטה. בלי מדרגות, שחותכות זו את זו */}
        <filter id={`${id}-blur`} filterUnits="userSpaceOnUse" x="-20" y="-30" width="120" height="90">
          <feGaussianBlur stdDeviation="1" />
        </filter>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="-20" y="-30" width="120" height="90">
          <path d={AREA} fill="#fff" />
          <g transform="translate(1.6 2.8)" filter={`url(#${id}-blur)`}>
            {shapes}
          </g>
        </mask>
        <path d={AREA} fillOpacity="0.6" mask={`url(#${id}-mask)`} />
      </g>
    </>
  )
}

/** תפוח תלת־ממדי, או תבנית שקועה בצורת תפוח כשעוד לא זכו בו. המרכז שלו ב־0,0 והרוחב 21. */
export function AppleShape({ place, full, className }: { place: number; full: boolean; className?: string }) {
  const id = useId()
  if (!full) return <Mould places={['']} />
  const { light, main, dark, line } = COLORS[place]!
  return (
    <g className={className} stroke={line} strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round">
      <radialGradient id={id} cx="0.32" cy="0.28" r="0.8">
        <stop offset="0" stopColor={light} />
        <stop offset="0.42" stopColor={main} />
        <stop offset="1" stopColor={dark} />
      </radialGradient>
      <path d={BODY} fill={`url(#${id})`} />
      <path d="M-3.5-5.8Q0-3.2 3.5-5.8" fill="none" stroke={dark} />
      <path d="M0-5Q-0.3-9 1.5-11.5" fill="none" stroke="#5a3a1a" strokeWidth="1.7" />
      <path d={LEAF} fill="#4f9f3a" stroke="#234f17" />
      <ellipse cx="-5" cy="-2.6" rx="1.7" ry="2.8" transform="rotate(28 -5 -2.6)" fill="#fff" fillOpacity="0.8" stroke="none" />
    </g>
  )
}

/** תפוח אחד, למשל ליד הסכום שלמעלה */
export function Apple({ place = 1, full = true }: { place?: number; full?: boolean }) {
  return (
    <svg className="apple-one" viewBox="-12 -14 24 25" aria-hidden="true">
      <AppleShape place={place} full={full} />
    </svg>
  )
}

/** המקום של כל תפוח בקשת. האמצעי גדול, ומצויר אחרון כדי שיהיה מקדימה */
const PLACES = ['translate(18 23) rotate(-10)', 'translate(40 19) scale(1.3)', 'translate(62 23) rotate(10)']

/** שלושה תפוחים מעל סרט שהוא סרגל מדידה. */
export function Apples({ count }: { count: number }) {
  return (
    <span className="apples">
      <svg viewBox="0 0 80 48" aria-hidden="true">
        {/* קודם השקעים, ומעליהם התפוחים, כדי ששקע לעולם לא יחתוך תפוח */}
        {count < MAX_STARS && <Mould places={PLACES.slice(count)} />}
        {[0, 2, 1]
          .filter((i) => i < count)
          .map((i) => (
            <g key={i} transform={PLACES[i]}>
              <AppleShape place={i} full />
            </g>
          ))}
        <path className="tail" d="M10 34L1 35l4 6-4 6 12-2zM70 34l9 1-4 6 4 6-12-2z" />
        <path className="ribbon" d="M8 33q32-8 64 0v11q-32-8-64 0z" />
        {/* שנתות, ארוכה כל חמש */}
        <path className="ticks" d={Array.from({ length: 19 }, (_, i) => {
          const x = 13 + i * 3
          const t = (x - 8) / 64
          return `M${x} ${(33 - 16 * t * (1 - t)).toFixed(1)}v${i % 5 ? 2.5 : 4.5}`
        }).join('')} />
      </svg>
      <span className="sr">
        {count} מתוך {MAX_STARS} תפוחים
      </span>
    </span>
  )
}
