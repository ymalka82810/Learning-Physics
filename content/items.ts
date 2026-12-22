/** חפץ שמקבלים בהתקדמות ומשמש להגנה על הממלכה. */
export interface Item {
  /** נשמר במסד הנתונים, ולכן לא משנים אותו אחרי שפורסם */
  id: string
  name: string
  /** מה אפשר לעשות איתו */
  power: string
  /** תת הנושא שנותן את החפץ. null כשהנושא עוד לא קיים באפליקציה */
  subtopicId: string | null
  /** שם הנושא, לחפץ שהנושא שלו עוד לא קיים */
  comingWith?: string
}

export const items: Item[] = [
  {
    id: 'rider',
    name: 'פרש מהיר',
    power: 'יוצא מהממלכה ופוגש את האויב בדרך, לפני שהוא מגיע לשער.',
    subtopicId: 'velocity-4',
  },
  {
    id: 'ram',
    name: 'איל ניגוח',
    power: 'פורץ מחסומים שהאויב הציב בדרך לממלכה.',
    subtopicId: 'newton-4',
  },
  {
    id: 'bow',
    name: 'חץ וקשת',
    power: 'עוצר מרחוק מתנקשים שמתקרבים לממלכה.',
    subtopicId: null,
    comingWith: 'זריקה אופקית',
  },
]
