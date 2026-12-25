/*
 * קלפי המדענים: לכל מדען סט של חמישה, גילויים וסיפורים מהחיים. כל עובדה נבדקה מול המקור שלידה.
 * עולם חדש מוסיף כאן את המדענים שלו. הציורים: art/render_awards.py
 */

export interface ScientistCard {
  /** נשמר במסד הנתונים, ולכן לא משנים אותו אחרי שפורסם. גם שם הקובץ: public/awards/card-<art>.webp */
  id: string
  art: string
  name: string
  fact: string
  /** first מקבלים כשפוגשים את המדען, ו־rare רק על הישגים */
  kind?: 'first' | 'rare'
  /** נושא בשאלות ההבנה שגם הוא נותן את הקלף */
  skillId?: string
}

export interface Scientist {
  id: string
  name: string
  /** תתי הנושאים שבהם פוגשים אותו */
  subtopics: readonly string[]
  cards: readonly ScientistCard[]
}

type Fact = Omit<ScientistCard, 'art' | 'name'> & { art?: string }

const scientist = (id: string, name: string, subtopics: readonly string[], facts: readonly Fact[]): Scientist => ({
  id,
  name,
  subtopics,
  cards: facts.map((fact) => ({ art: fact.id, name, ...fact })),
})

export const scientists: readonly Scientist[] = [
  // https://mathshistory.st-andrews.ac.uk/Biographies/Archimedes
  scientist('archimedes', 'ארכימדס', ['units-1'], [
    { id: 'archimedes-screw', kind: 'first', fact: 'המציא משאבה בצורת בורג. בכמה מקומות בעולם משתמשים בה עד היום.' },
    { id: 'reading', art: 'archimedes', skillId: 'reading', fact: 'ניסח את חוק המנוף ואת חוק הציפה.' },
    { id: 'archimedes-pi', fact: 'חישב את π בעזרת מצולעים של 96 צלעות, בתוך המעגל ומחוצה לו.' },
    { id: 'archimedes-ship', fact: 'מספרים שמשך ספינה שלמה לבדו, בעזרת גלגלות וחבל.' },
    { id: 'archimedes-trap', kind: 'rare', fact: 'שלח לעמיתים משפטים, ושתל בהם שניים שגויים, כדי לתפוס את מי שטוען שגילה הכול לפניו.' },
  ]),
  // https://mathshistory.st-andrews.ac.uk/Biographies/Pythagoras/
  scientist('pythagoras', 'פיתגורס', ['math-1', 'math-2'], [
    { id: 'pythagoras-strings', kind: 'first', fact: 'שם לב שמיתרים נשמעים נעים יחד כשהיחס בין האורכים שלהם הוא של מספרים שלמים.' },
    { id: 'formula', art: 'pythagoras', skillId: 'formula', fact: 'המשפט שנקרא על שמו היה מוכר בבבל הרבה לפניו.' },
    { id: 'pythagoras-earth', fact: 'לימד שכדור הארץ הוא באמת כדור.' },
    { id: 'pythagoras-venus', fact: 'הבין שכוכב הערב וכוכב הבוקר הם אותו כוכב לכת: נוגה.' },
    { id: 'pythagoras-scroll', kind: 'rare', fact: 'לא נשארה אף מילה שכתב. כל מה שיודעים עליו סיפרו אחרים.' },
  ]),
  // https://mathshistory.st-andrews.ac.uk/Biographies/Descartes
  scientist('descartes', 'דקארט', ['velocity-3', 'velocity-6'], [
    { id: 'descartes-axes', kind: 'first', fact: 'חיבר בין אלגברה לגאומטריה. מערכת הצירים שבכל גרף נקראת על שמו.' },
    { id: 'descartes-bed', fact: 'בבית הספר הרשו לו להישאר במיטה עד 11 בבוקר.' },
    { id: 'descartes-dreams', fact: 'בנובמבר 1619 חלם שלושה חלומות, וראה בהם רגע חשוב בחייו.' },
    { id: 'descartes-book', fact: 'אחרי שגלילאו הורשע, ויתר על פרסום הספר שלו ״העולם״.' },
    { id: 'descartes-dawn', kind: 'rare', fact: 'הזמינו אותו ללמד בארמון בשוודיה. השיעורים התחילו ב־5 בבוקר.' },
  ]),
  // https://mathshistory.st-andrews.ac.uk/Biographies/Galileo/
  scientist('galileo', 'גלילאו', ['velocity-5', 'velocity-7', 'fall-1', 'fall-2', 'fall-3', 'fall-4'], [
    { id: 'galileo-medicine', kind: 'first', fact: 'התחיל ללמוד רפואה בפיזה, ועזב בלי תואר.' },
    { id: 'graphs', art: 'galileo', skillId: 'graphs', fact: 'חקר נפילה בעזרת כדורים במישור משופע, כי נפילה ישרה הייתה מהירה מדי למדידה.' },
    { id: 'galileo-moons', fact: 'גילה ארבעה ירחים שמקיפים את צדק, ופרסם את זה ב־1610.' },
    { id: 'galileo-house', fact: 'אחרי המשפט שלו חי במעצר בית, ליד פירנצה.' },
    { id: 'galileo-clock', kind: 'rare', fact: 'בזקנתו תכנן שעון מטוטלת. בנו ניסה לבנות אותו, ולא הצליח.' },
  ]),
  // https://newtonproject.ox.ac.uk/his-life-and-work-at-a-glance
  scientist('newton', 'ניוטון', ['newton-1', 'newton-2', 'newton-3', 'newton-4', 'newton-5', 'newton-6', 'newton-7', 'newton-13'], [
    { id: 'newton-telescope', kind: 'first', fact: 'בנה את טלסקופ המראה הראשון שעבד.' },
    { id: 'intuition', art: 'newton', skillId: 'intuition', fact: 'את שלושת חוקי התנועה פרסם ב־1687, בספר פרינקיפיה.' },
    { id: 'newton-plague', fact: 'כשמגפה השאירה אותו בבית, הניח שם את היסודות לחשבון האינפיניטסימלי.' },
    { id: 'newton-mint', fact: 'ב־1696 קיבל תפקיד בכיר במטבעה המלכותית, המקום שמייצר את המטבעות.' },
    { id: 'newton-apple', kind: 'rare', fact: 'סיפר, עשרות שנים אחר כך, שתפוח נופל גרם לו לחשוב על הכבידה.' },
  ]),
  // https://en.wikipedia.org/wiki/Guillaume_Amontons
  // https://encyclopedia.com/science/dictionaries-thesauruses-pictures-and-press-releases/amontons-guillaume
  scientist('amontons', 'אמונטון', ['newton-8', 'newton-9', 'newton-10', 'newton-11', 'newton-12'], [
    { id: 'amontons-load', kind: 'first', fact: 'החוק הראשון שלו: החיכוך גדל ביחס ישר לכוח שמצמיד את המשטחים.' },
    { id: 'amontons-area', fact: 'החוק השני שלו: החיכוך לא תלוי בשטח המגע. ארגז שוכב וארגז עומד מחליקים אותו דבר.' },
    { id: 'amontons-ear', fact: 'בגיל הנעורים כמעט הפסיק לשמוע, ואז התחיל להתעניין במכונות.' },
    { id: 'amontons-water-clock', fact: 'הציע שעון מים שימדוד זמן גם על ספינה בים.' },
    { id: 'amontons-telegraph', kind: 'rare', fact: 'הדגים למשפחת המלוכה טלגרף אופטי: הודעות שעוברות רחוק בעזרת סימנים שרואים.' },
  ]),
]

/** מדענים שהעולם שלהם עוד לא נבנה. הקלף הראשון שלהם ניתן כבר היום על שאלות ההבנה */
export const guests: readonly ScientistCard[] = [
  { id: 'diagrams', art: 'hooke', skillId: 'diagrams', name: 'הוק', fact: 'חוק הוק: כוח הקפיץ גדל ביחס ישר להתארכות שלו.' },
  { id: 'signs', art: 'kepler', skillId: 'signs', name: 'קפלר', fact: 'גילה שכוכבי הלכת נעים באליפסות, והשמש באחד המוקדים.' },
  { id: 'math', art: 'einstein', skillId: 'math', name: 'איינשטיין', fact: 'פרס הנובל ניתן לו על האפקט הפוטואלקטרי, ולא על היחסות.' },
  { id: 'check', art: 'curie', skillId: 'check', name: 'מארי קירי', fact: 'קיבלה פרס נובל בשני מדעים שונים: פיזיקה וכימיה.' },
]

export const allCards: readonly ScientistCard[] = [...scientists.flatMap((s) => s.cards), ...guests]
