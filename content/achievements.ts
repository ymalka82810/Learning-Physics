/*
 * ההישגים. לכל אחד שלוש מדליות: ארד, כסף וזהב. כסף, זהב והישג נסתר נותנים גם קלף נדיר,
 * וזהב נותן גם את מסגרת הזהב. הספירה עצמה ב־src/game/feats.ts, והציורים ב־art/feats.py.
 * המזהים נשמרים בחשבון, ולכן לא משנים אותם.
 */
export const MEDALS = ['ארד', 'כסף', 'זהב'] as const
export type Medal = 1 | 2 | 3
export const MEDAL_ART = ['bronze', 'silver', 'gold'] as const

export interface Achievement {
  id: string
  name: string
  /** מה סופרים, אחרי המספר: ״5 ימים ברצף...״ */
  what: string
  /** כשהמספר הוא 1, במקום המספר ו־what */
  one?: string
  /** איך עושים את זה, במשפט */
  how: string
  targets: readonly [number, number, number]
}

export const achievements: Achievement[] = [
  { id: 'days', name: 'גוף בתנועה', what: 'ימים ברצף בחזרה היומית', how: 'גמרו את החזרה היומית יום אחרי יום.', targets: [3, 14, 60] },
  { id: 'smooth', name: 'בלי חיכוך', what: 'סעיפים בלי רמז', how: 'פתרו סעיפים נכון בלי לפתוח רמז.', targets: [25, 100, 500] },
  { id: 'aim', name: 'קליעה למטרה', what: 'תשובות נכונות ברצף, בניסיון הראשון', how: 'ענו נכון בניסיון הראשון, שוב ושוב, בלי טעות באמצע.', targets: [5, 15, 30] },
  { id: 'orchard', name: 'המטע', what: 'שלבים עם שלושה תפוחים', how: 'אספו את כל שלושת התפוחים בשלבים של המפה.', targets: [10, 100, 500] },
  { id: 'reaction', name: 'פעולה ותגובה', what: 'חזרות מוצלחות אחרי כישלון', one: 'חזרה מוצלחת אחת אחרי כישלון', how: 'חזרו לשלב או לשאלה שלא הצליחו, ופתרו.', targets: [1, 10, 50] },
  { id: 'spy', name: 'בלש הטעויות', what: 'טעויות שנמצאו', how: 'מצאו את השורה השגויה בפתרונות של ״למצוא את הטעות״.', targets: [5, 20, 50] },
  { id: 'painter', name: 'יד של צייר', what: 'גרפים שצוירו נכון', how: 'ציירו נכון את הגרפים בשאלות ההבנה.', targets: [5, 20, 50] },
  { id: 'seer', name: 'נביא', what: 'ניחושים מדויקים', how: 'נחשו נכון, בניסיון הראשון, ב״לנחש ואז לראות״.', targets: [3, 10, 30] },
  { id: 'collector', name: 'אספן', what: 'סטים שלמים של קלפים', one: 'סט שלם אחד', how: 'השלימו את כל חמשת הקלפים של אותו מדען.', targets: [1, 10, 31] },
]

export interface HiddenAchievement {
  id: string
  name: string
  /** מתגלה רק אחרי שמשיגים אותו */
  why: string
}

/*
 * מאדים: Mars Climate Orbiter אבדה ב־1999, כי תוכנה אחת חישבה מתקף בליברה כפול שנייה והשנייה ציפתה לניוטון כפול שנייה.
 * https://science.nasa.gov/mission/mars-climate-orbiter/
 */
export const hiddenAchievements: HiddenAchievement[] = [
  { id: 'mars', name: 'מעבדה במאדים', why: 'טעיתם ביחידות, מצאתם את זה ותיקנתם. ב־1999 אבדה חללית בדרך למאדים בגלל בלבול ביחידות' },
  { id: 'stubborn', name: 'לא מוותרים', why: 'שלושה תפוחים בשלב שניסיתם לפחות חמש פעמים' },
  { id: 'proud', name: 'ניוטון היה גאה', why: 'שלושה תפוחים בכל שלבי הכוחות, ברצף אחד בלי לפספס' },
]
