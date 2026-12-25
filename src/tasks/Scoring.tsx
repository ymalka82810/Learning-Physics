import { Picker } from '../play/Picker'
import { Cards, Toggle } from './chain/ui'
import { hasRecap, type Draft } from './draft'
import { MOST } from './makeVersions'

type Change = (next: Partial<Draft>) => void

export function Scoring({ draft, onChange }: { draft: Draft; onChange: Change }) {
  return (
    <section className="card task-form">
      <h2>ניקוד</h2>
      <Picker
        label="תלמיד טעה בסעיף, והמשיך נכון מהתשובה שלו"
        value={draft.carried ?? 'keep'}
        options={[
          { value: 'keep', name: 'לא מאבד ניקוד על ההמשך' },
          { value: 'deduct', name: 'מאבד ניקוד גם על ההמשך' },
        ]}
        onChange={(value) => onChange({ carried: value === 'deduct' ? 'deduct' : undefined })}
      />
      <p className="feedback hint">{draft.carried ? 'שימו לב: טעות אחת בתחילת השאלה תוריד ניקוד גם בכל מה שאחריה.' : 'שימו לב: תלמיד עם טעות נגררת לא יאבד ניקוד על הסעיפים שאחריה.'}</p>
      <Picker label="כמה מותר לסטות מהתשובה (עיגולים)" value={String(draft.tolerance)} options={['1', '2', '3', '5'].map((p) => ({ value: p, name: `${p}%` }))} onChange={(p) => onChange({ tolerance: Number(p) })} />
      <p className="muted">האתר מסביר לכם כל תשובה שלא התאימה, ואת הניקוד תמיד אפשר לשנות ביד.</p>
    </section>
  )
}

export function Redo({ draft, onChange }: { draft: Draft; onChange: Change }) {
  return (
    <section className="card task-form">
      <h2>תיקון תשובות</h2>
      <p className="muted">במטלה אפשר לחזור ולתקן בלי הגבלה, עד המועד. אתם רואים כל שיפור בציון. מי שקיבל ציון מלא סיים, והמטלה נסגרת עבורו.</p>
      <Toggle
        label="לתקן רק באישור שלי"
        on={!!draft.askFirst}
        set={(on) => onChange({ askFirst: on || undefined })}
        off="התלמידים מתקנים לבד, מתי שהם רוצים."
        onText="אחרי תשובה לא נכונה התלמיד שולח לכם בקשה לתקן. תקבלו עליה התראה, ותאשרו או תדחו."
      />
    </section>
  )
}

export function AfterRecap({ draft, onChange }: { draft: Draft; onChange: Change }) {
  if (!hasRecap(draft.items)) return null
  return (
    <section className="card task-form">
      <h2>אחרי שתלמיד רואה ערכים נכונים</h2>
      <p className="muted">יש סעיף שמתחיל ב״ידוע כי...״. מותר אז לחזור ולתקן את הסעיפים שלפניו?</p>
      <Cards
        value={draft.allowFix ? 'allow' : 'lock'}
        options={[
          { value: 'lock', name: 'לא, הם ננעלים', about: 'לפני הסעיף התלמיד מקבל אזהרה. מי שכתב 8 כשהתשובה 10, נשאר עם 8.' },
          { value: 'allow', name: 'כן, מותר לתקן', about: 'מי שכתב 8 רואה את ה־10, חוזר, מתקן ומקבל ניקוד, גם אם לא ידע לחשב.' },
        ]}
        onPick={(value) => onChange({ allowFix: value === 'allow' || undefined })}
      />
    </section>
  )
}

export function AntiCopy({ draft, onChange }: { draft: Draft; onChange: Change }) {
  return (
    <section className="card task-form">
      <h2>נגד העתקות</h2>
      <p className="muted">השאלות והסעיפים תמיד נשארים באותו סדר.</p>
      <Toggle
        label="לערבב את התשובות לבחירה"
        on={!!draft.shuffle}
        set={(on) => onChange({ shuffle: on || undefined })}
        off="כולם רואים את התשובות באותו סדר."
        onText="כל תלמיד רואה את אותן תשובות בסדר אחר. ״אחר״ נשאר אחרון."
      />
      <Toggle
        label="כמה גרסאות עם מספרים שונים"
        on={draft.versions > 1}
        set={(on) => onChange({ versions: on ? 3 : 1 })}
        off="כולם מקבלים את המספרים שהקלדתם."
        onText="כל תלמיד מקבל באקראי אחת מהגרסאות, ולכן לשכן יכולה להיות תשובה אחרת. את כל הגרסאות תראו לפני השליחה."
      />
      {draft.versions > 1 && <Picker label="כמה גרסאות, כולל שלכם" value={String(draft.versions)} options={Array.from({ length: MOST - 1 }, (_, i) => String(i + 2)).map((n) => ({ value: n, name: n }))} onChange={(n) => onChange({ versions: Number(n) })} />}
    </section>
  )
}
