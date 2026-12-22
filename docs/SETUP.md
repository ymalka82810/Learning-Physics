# חיבור האתר בפעם הראשונה

את השלבים האלה עושה יוחאי פעם אחת, כי הם דורשים את החשבונות שלו.

## לפני המיזוג

1. **GitHub Pages.** ב[הגדרות Pages](https://github.com/ymalka82810/Learning-Physics/settings/pages), תחת Source, לבחור **GitHub Actions**.
2. **כתובת הכניסה.** ב[הגדרות הכניסה של Firebase](https://console.firebase.google.com/project/learning-physics-553f7/authentication/settings), תחת Authorized domains, להוסיף `ymalka82810.github.io`.
3. **כללי האבטחה.** ב[מסך הכללים](https://console.firebase.google.com/project/learning-physics-553f7/firestore/rules) למחוק את מה שכתוב, להדביק את כל התוכן של [`firestore.rules`](../firestore.rules) וללחוץ Publish. עד אז האתר לא יכול לשמור כלום.

## אחרי המיזוג

1. מחכים כמה דקות ונכנסים ל־https://ymalka82810.github.io/Learning-Physics/ עם חשבון גוגל.
2. **המנהל הראשי הראשון.** במסך החשבון מעתיקים את ״מזהה משתמש״. ב[מסד הנתונים](https://console.firebase.google.com/project/learning-physics-553f7/firestore/data) לוחצים Start collection, וממלאים:
   - Collection ID: `roles`
   - Document ID: המזהה שהועתק
   - שדה אחד: `role`, מסוג string, עם הערך `head`
3. באתר מופיע אזור ניהול. ב״כיתות״ פותחים כיתה ומקבלים קוד הצטרפות לתלמידים.
4. אחרי שהשותף נכנס לאתר פעם אחת, ממנים אותו ב״הרשאות״ למנהל ראשי.

## בהמשך

- כל מיזוג ל־`main` מפרסם את האתר מחדש, רק אם כל הבדיקות עברו.
- שינוי ב־`firestore.rules` לא מתפרסם לבד. צריך להדביק אותו שוב במסך הכללים.
- לא מעלים למאגר מפתח של חשבון שירות (service account). הפרטים שב־`src/shared/firebase.ts` גלויים ממילא לכל גולש, ומי שמגן על הנתונים הם הכללים.
