import { missions } from '../story/story'

export function AboutText() {
  return (
    <>
      <section className="card">
        <h2>מה זה</h2>
        <p>
          ״לומדים פיזיקה״ הוא אתר ללימוד מכניקה דרך סיפור. סערה ניתקה כפר בהרים, ובכל שלב חישוב אחד מקרב אליו את העזרה. כרגע יש בסיפור{' '}
          {missions.length} שלבים.
        </p>
        <p>האתר נבנה בשביל תלמידי מכינה לתואר שמשלימים פיזיקה, והשימוש בו חינם.</p>
      </section>
      <section className="card">
        <h2>מה יש בו</h2>
        <ul>
          <li>סיפור: שלבים מהקל לקשה, עם ציור או גרף לכל שאלה.</li>
          <li>תרגול: הסברים, נוסחאות ושאלות עם מספרים חדשים בכל פעם, ופתרון מלא.</li>
          <li>הכיתה: לוח מובילים, צ'אט ושיחה פרטית עם המורה.</li>
        </ul>
      </section>
      <section className="card">
        <h2>מי בונה אותו</h2>
        <p>
          יוחאי ושותף, בזמנם החופשי. הקוד <a href="https://github.com/ymalka82810/Learning-Physics">גלוי לכולם ב־GitHub</a>.
        </p>
      </section>
      <section className="card">
        <h2>מצאתם טעות? יש לכם רעיון?</h2>
        <p>בכל שאלה יש כפתור ״יש טעות בשאלה?״. על כל דבר אחר אפשר לכתוב במסך ״הודעות״, בתחתית האתר.</p>
      </section>
    </>
  )
}
