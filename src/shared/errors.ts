/** הודעה בעברית לשגיאות נפוצות של Firebase. null פירושו שאין מה להציג. */
export function errorText(error: unknown): string | null {
  const code = (error as { code?: string } | null)?.code ?? ''
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null
    case 'site/moved':
      return 'האתר עבר לכתובת f-equals-ma.web.app. נכנסים אליו שם, ומוחקים את החשבון משם.'
    case 'auth/web-storage-unsupported':
      return 'הדפדפן חוסם שמירת מידע, למשל בגלישה פרטית. פתחו את האתר בחלון רגיל.'
    case 'auth/popup-blocked':
      return 'הדפדפן חסם את חלון הכניסה. אפשרו חלונות קופצים לאתר ונסו שוב.'
    case 'auth/unauthorized-domain':
      return 'כתובת האתר עוד לא אושרה לכניסה עם גוגל. מנהל האתר צריך להוסיף אותה ב־Firebase.'
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב.'
    case 'permission-denied':
      return 'זה עוד לא זמין אצלך. אם זה נמשך, כתבו לנו במסך ההודעות.'
    default:
      console.error(error)
      return 'משהו השתבש. נסו שוב, ואם זה חוזר, רעננו את הדף.'
  }
}
