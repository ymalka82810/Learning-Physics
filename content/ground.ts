import type { Ground } from '../src/engine/ground'

/*
 * על מה עומדים בשאלות שהטקסט שלהן אומר את זה: קרח, שלג, בוץ.
 * רשימה: לכל סעיף בנפרד, כשהקרקע משתנה באמצע. null: קרקע רגילה.
 * כשמוסיפים שאלה שכתובים בה קרח, שלג או בוץ, מוסיפים אותה כאן. הבדיקות נכשלות בלי זה.
 */
export const grounds: Record<string, Ground | (Ground | null)[]> = {
  'newton-3-glide': 'ice',
  'newton-4-acceleration': 'ice',
  'newton-4-net-force': 'snow',
  'newton-4-headwind': 'ice',
  'newton-4-two-pulls': 'ice',
  'newton-6-skaters': 'ice',
  // עפר, קרח ושוב עפר
  'newton-8-ice-road': ['dirt', 'dirt', 'dirt', 'ice', 'ice', 'ice', 'dirt', 'dirt'],
  'newton-9-smooth': 'snow',
  'newton-9-yard': 'snow',
  'newton-11-pull': 'ice',
  'newton-12-hold-and-release': 'ice',
  'newton-13-rough': 'mud',
  'intuition-glide': 'ice',
  // רמפה: קרשים, ולא גבעת עפר
  'newton-9-hold': 'plank',
  'newton-9-rough': 'plank',
  'newton-12-climb': 'plank',
  'newton-12-drag': 'plank',
}
