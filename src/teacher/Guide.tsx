import { Doodle, type DoodleName } from '../nerdy/Doodle'
import { PageHead } from '../shared/PageHead'
import './guide.css'
import { FoldArrow } from '../shared/FoldArrow'

/**
 * עזרה למורה: איך בונים מבחן, שולחים ורואים תוצאות. התמונות ב־public/guide צולמו מהאתר עם כיתה לדוגמה,
 * ומספר הצעד מסומן בתוכן. כשמסך כזה משתנה צריך לצלם אותו מחדש. כל הצעדים כתובים גם בטקסט,
 * כדי שיועילו גם למי שהתמונות חסומות אצלו.
 */
const PARTS: { title: string; doodle: DoodleName; steps: { step: number; image?: number; text: string }[] }[] = [
  {
    title: 'בונים שאלה',
    doodle: 'block',
    steps: [
      { step: 1, image: 1, text: 'במסך ״מלמדים״ לוחצים על ״מבחנים״.' },
      { step: 2, image: 2, text: 'לוחצים ״מבחן חדש״.' },
      { step: 3, image: 3, text: 'לוחצים ״לבנות שאלה״.' },
      { step: 4, image: 4, text: 'בוחרים נושא. לחוק השני של ניוטון: ״כוחות על משטח אופקי״.' },
      { step: 5, image: 5, text: 'כותבים מסה, כוח ושאר הנתונים, וממשיכים לסעיף א׳. לוחצים ״שואלים״.' },
      { step: 6, image: 6, text: 'בוחרים מה שואלים. את התשובה האתר מחשב.' },
      { step: 7, image: 7, text: 'לשאלה אמריקאית בוחרים ״בוחר מתוך תשובות״. האתר מציע תשובות שגויות, ואפשר לשנות אותן. שומרים את הסעיף.' },
    ],
  },
  {
    title: 'מוסיפים שאלה משלכם',
    doodle: 'apple',
    steps: [
      { step: 8, image: 8, text: 'לוחצים ״להוסיף סעיף ב׳״, ואז ״שואלים״.' },
      { step: 9, image: 9, text: 'בוחרים ״שאלה משלי, עם תשובות שאני כותב״, כותבים את השאלה והתשובות, ומסמנים בעיגול את הנכונה. שומרים את הסעיף.' },
      { step: 10, image: 10, text: 'לוחצים ״השאלה מוכנה״.' },
    ],
  },
  {
    title: 'קובעים זמנים ושולחים',
    doodle: 'pendulum',
    steps: [
      { step: 11, image: 11, text: 'לוחצים ״המשך להגדרות״.' },
      { step: 12, image: 12, text: 'קובעים שם ומתי המבחן נפתח. לפני כן התלמידים לא רואים את השאלות.' },
      { step: 13, image: 13, text: 'לוחצים ״המשך לבדיקה ושליחה״. כדאי לעבור על השאלות והתשובות.' },
      { step: 14, text: 'אפשר לנסות קודם ב״לעשות את המבחן כמו תלמיד״.' },
      { step: 15, image: 14, text: 'לוחצים ״לשלוח״ לכיתה.' },
    ],
  },
  {
    title: 'רואים תוצאות',
    doodle: 'podium',
    steps: [
      { step: 16, image: 15, text: 'ב״מבחנים״ לוחצים על המבחן.' },
      { step: 17, image: 16, text: 'בראש העמוד: ממוצע, חציון, פיזור הציונים, על מה לחזור ולמי לעזור.' },
      { step: 18, image: 17, text: 'ליד כל שאלה: אחוז ההצלחה, ומי ענה תשובה לא נכונה. את כל הציונים אפשר להוריד לאקסל ממסך ״ציונים״.' },
    ],
  },
]

export function Guide() {
  return (
    <>
      <PageHead to="" place="מלמדים" title="עזרה למורה" />
      <p className="guide-intro">איך מכינים מבחן. מטלה מכינים באותה דרך, דרך ״מטלות״. בתמונות כיתה ותלמידים לדוגמה.</p>
      {PARTS.map((part) => (
        <details key={part.title} className="guide-part">
          <summary>
            <Doodle name={part.doodle} />
            <strong>
              <span>{part.title}</span>
            </strong>
            <FoldArrow />
          </summary>
          <ol className="guide">
            {part.steps.map((step) => (
              <li key={step.step} value={step.step} data-step={step.step}>
                <p>{step.text}</p>
                {step.image && <img src={`./guide/${String(step.image).padStart(2, '0')}.webp`} alt="" width="585" height="1266" loading="lazy" />}
              </li>
            ))}
          </ol>
        </details>
      ))}
    </>
  )
}
