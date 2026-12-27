/*
 * בספר f היא תדירות ו־T זמן מחזור, אבל אותן אותיות הן גם החיכוך והמתיחות, שהמורה יכול לסמן אחרת.
 * התו הבלתי נראה שאחרי האות אומר להחלפת הסימונים לא לגעת בה (src/questions/notation.ts).
 */
export const FREQ = 'f\u2060'
export const PERIOD = 'T\u2060'
export const PI = Math.PI
export const near = (x: number) => Math.round(x * 1000) / 1000

/** תאוצה זוויתית. זו לא זווית, גם כשהכיתה מסמנת זוויות ב־α */
export const ANGACC = 'α\u2060'
/** בנושא שיש בו תאוצה זוויתית α, הזווית נשארת θ */
export const THETA = 'θ\u2060'
/** שקול הכוחות נשאר ΣF בנושאים שבהם R הוא הרדיוס */
export const NET = 'ΣF\u2060'
/** תשובה שאפשר להקליד: ספרה אחת אחרי הנקודה בשאלה, שתיים בסעיף */
export const one = (x: number) => Math.round(x * 10) / 10
export const two = (x: number) => Math.round(x * 100) / 100
