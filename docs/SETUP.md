# חיבור האתר בפעם הראשונה

את השלבים האלה עושה יוחאי פעם אחת, כי הם דורשים את החשבונות שלו.

## לפני המיזוג

1. **GitHub Pages.** ב[הגדרות Pages](https://github.com/ymalka82810/Learning-Physics/settings/pages), תחת Source, לבחור **GitHub Actions**.
2. **כתובת הכניסה.** ב[הגדרות הכניסה של Firebase](https://console.firebase.google.com/project/learning-physics-553f7/authentication/settings), תחת Authorized domains, להוסיף `ymalka82810.github.io`.
3. **כללי האבטחה.** ב[מסך הכללים](https://console.firebase.google.com/project/learning-physics-553f7/firestore/rules) למחוק את מה שכתוב, להדביק את כל התוכן של [`firestore.rules`](../firestore.rules) וללחוץ Publish. עד אז האתר לא יכול לשמור כלום.

## אחרי המיזוג

1. מחכים כמה דקות ונכנסים ל־https://ymalka82810.github.io/Learning-Physics/ עם חשבון גוגל.
2. **המנהל הראשי** נקבע לפי מזהה המשתמש (מופיע ב־Firebase Console, תחת Authentication ואז Users), בשני מקומות שחייבים להיות זהים: `src/shared/owner.ts` ו־`firestore.rules`. כרגע זה יוחאי. אם החשבון נמחק ונוצר מחדש, המזהה משתנה וצריך לעדכן את שניהם.
3. מורה פותח כיתה מההגדרות (״מורים: פתיחת כיתה״), מנהל האתר מאשר במסך ״ניהול האתר״, והמורה שולח לתלמידים את קישור ההזמנה.

את ההגדרות שלמעלה עושים פעם אחת לכל האתר. תלמידים פותחים את הקישור ונכנסים עם גוגל, בלי שום הגדרה.

## בהמשך

- כל מיזוג ל־`main` מפרסם את האתר מחדש, רק אם כל הבדיקות עברו.
- שינוי ב־`firestore.rules` מתפרסם לבד אחרי מיזוג ל־`main` (`.github/workflows/rules.yml`). זה דורש הגדרה חד פעמית: לפתוח את [Cloud Shell](https://shell.cloud.google.com/?project=learning-physics-553f7&show=terminal) ולהריץ את הפקודה שבראש [`scripts/setup-rules-publish.sh`](../scripts/setup-rules-publish.sh). לא נוצר מפתח.
- האתר מתפרסם גם ל־https://f-equals-ma.web.app. ההגדרה החד פעמית: להריץ ב־Cloud Shell את הפקודה שבראש [`scripts/setup-hosting-publish.sh`](../scripts/setup-hosting-publish.sh), לפני מיזוג הפרסום ל־Firebase.
- **כניסה עם גוגל בכתובת החדשה.** ב־[Google Cloud](https://console.cloud.google.com/apis/credentials?project=learning-physics-553f7) לפתוח את Web client, ותחת Authorized redirect URIs להוסיף `https://f-equals-ma.web.app/__/auth/handler`, בלי למחוק את מה שכבר שם. בלי זה הכניסה בכתובת הזאת נחסמת (`redirect_uri_mismatch`). הכניסה עובדת רק מהכתובת הזאת: מי שנכנס לכתובת הישנה בלי להיות מחובר עובר לבד לחדשה (`src/account/signInPlace.ts`).
- לא מעלים למאגר מפתח של חשבון שירות (service account). הפרטים שב־`src/shared/firebase.ts` גלויים ממילא לכל גולש, ומי שמגן על הנתונים הם הכללים.
