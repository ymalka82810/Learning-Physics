/**
 * החלפת מורה: מה שהיה בשיחה פרטית בזמנו של מורה קודם לא מוצג למורה של עכשיו.
 * התלמיד ממשיך לראות הכול. ההסתרה היא במסך בלבד.
 * לא שמור במסד מתי הוחלף המורה, ולכן הגבול הוא ההודעה האחרונה שכתב מורה אחר.
 */
interface Written {
  uid: string
  fromAdmin: boolean
}

export const fromEarlierTeacher = (m: Written, teacher: string) => m.fromAdmin && m.uid !== teacher

/** ההודעות (מהישנה לחדשה) שאחרי ההודעה האחרונה של מורה אחר */
export const sinceEarlierTeacher = <T extends Written>(messages: T[], teacher: string) =>
  messages.slice(messages.findLastIndex((m) => fromEarlierTeacher(m, teacher)) + 1)
