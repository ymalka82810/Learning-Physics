import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { mission } from '../../src/story/mission'
import { qty } from '../quantity'
import { part } from '../section'
import {
  boardAccel, boardScene, boardText, boxAccel, boxWay, climbScene, climbText, climbTension, hangAccel, heavyAccel, hoistScene, hoistText, lightAccel, loadAccel, minClimb,
  moverScene, moverText, ropeForce, tableAccel,
  type Board, type Climb, type Hoist, type Mover,
} from './15-different'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

const FORCE = { unit: 'ניוטון', sign: 'N' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const METER = { unit: 'מטר', sign: 'm' }

const board: Sections<Board> = {
  intro: boardText,
  whole: 0,
  scene: boardScene,
  parts: [
    part<Board>({ weight: 1, ...ACCEL, sym: 'a₁', got: 'תאוצת הארגז:', ask: () => 'מהי תאוצת הארגז?', answer: boxAccel,
      hint: 'הכוח האופקי היחיד על הארגז הוא החיכוך.', how: 'מקדם כפול g. המסה מצטמצמת.', math: (n) => `a₁ = ${f(n.mu)} · ${G}` }),
    part<Board>({ weight: 2, ...ACCEL, sym: 'a₂', got: 'תאוצת הלוח:', ask: () => 'מהי תאוצת הלוח?', answer: boardAccel,
      hint: 'הארגז מפעיל על הלוח חיכוך בכיוון ההפוך לכוח.', how: 'הכוח פחות החיכוך, חלקי מסת הלוח.', math: (n) => `a₂ = (${n.F} − ${f(n.mu)} · ${n.m} · ${G}) / ${n.M}`,
      mistakes: (n) => [{ value: n.F / (n.m + n.M), explain: 'הארגז מחליק, ולכן לגופים אין אותה תאוצה.' }] }),
  ],
}

const hoist: Sections<Hoist> = {
  intro: hoistText,
  whole: 0,
  scene: hoistScene,
  parts: [
    part<Hoist>({ weight: 2, ...FORCE, sym: 'T', got: 'המתיחות בחוט:', ask: () => 'מהי המתיחות בחוט?', answer: ropeForce,
      hint: 'על גלגלת חסרת מסה הכוחות מתאזנים.', how: 'שני צדי החוט יחד שווים לכוח.', math: (n) => `T = ${n.F} / 2`,
      mistakes: (n) => [{ value: n.F, explain: 'הגלגלת נמשכת על ידי שני צדי החוט, ולכן כל צד נושא חצי.' }] }),
    part<Hoist>({ weight: 2, ...ACCEL, sym: 'a₁', uses: ['T'], got: 'תאוצת השק הקל:', ask: (n) => `מהי תאוצת השק שמסתו ${qty(n.m1, 'kg')}?`, answer: lightAccel,
      hint: 'על השק פועלים המתיחות והמשקל.', how: 'המתיחות חלקי המסה, פחות g.', math: (n) => `a₁ = ${f(ropeForce(n))} / ${n.m1} − ${G}` }),
    part<Hoist>({ weight: 3, ...ACCEL, sym: 'a₂', uses: ['T'], got: 'תאוצת השק הכבד:', ask: (n) => `מהי תאוצת השק שמסתו ${qty(n.m2, 'kg')}?`, answer: heavyAccel,
      hint: 'אותה מתיחות, מסה אחרת.', how: 'המתיחות חלקי המסה, פחות g.', math: (n) => `a₂ = ${f(ropeForce(n))} / ${n.m2} − ${G}`,
      mistakes: (n) => [{ value: lightAccel(n), explain: 'לשקים מסות שונות, ולכן גם תאוצות שונות.' }] }),
  ],
}

const mover: Sections<Mover> = {
  intro: moverText,
  whole: 0,
  scene: moverScene,
  parts: [
    part<Mover>({ weight: 3, ...METER, sym: 'x', got: 'הדרך של הארגז:', ask: (n) => `המשקולת ירדה ${qty(n.d, 'm')}. איזה מרחק עבר הארגז?`, answer: boxWay,
      hint: 'כמה חוט השתחרר? יש שני קטעים שמתארכים.', how: 'שני קטעי החוט מתארכים, ולכן הארגז עובר פי שניים.', math: (n) => `x = 2 · ${f(n.d)}`,
      mistakes: (n) => [{ value: n.d, explain: 'בגלגלת נעה שני קטעי חוט מתארכים יחד.' }] }),
    part<Mover>({ weight: 4, ...ACCEL, sym: 'a₂', got: 'תאוצת המשקולת:', ask: () => 'מהי תאוצת המשקולת?', answer: hangAccel,
      hint: 'כתבו את החוק השני לכל גוף, ואת הקשר a₁ = 2a₂.', how: 'מ־T = m · 2a₂ ומ־M · g − 2T = M · a₂.', math: (n) => `a₂ = (${n.M} · ${G}) / (${n.M} + 4 · ${n.m})` }),
    part<Mover>({ weight: 3, ...ACCEL, sym: 'a₁', uses: ['a₂'], got: 'תאוצת הארגז:', ask: () => 'מהי תאוצת הארגז?', answer: tableAccel,
      hint: 'הארגז עובר באותו זמן דרך כפולה.', how: 'דרך כפולה באותו זמן, ולכן תאוצה כפולה.', math: (n) => `a₁ = 2 · ${f(hangAccel(n))}`,
      mistakes: (n) => [{ value: hangAccel(n), explain: 'זו תאוצת המשקולת. הארגז מאיץ פי שניים.' }] }),
  ],
}

const climb: Sections<Climb> = {
  intro: climbText,
  whole: 0,
  scene: climbScene,
  parts: [
    part<Climb>({ weight: 3, ...ACCEL, sym: 'aₘᵢₙ', got: 'תאוצת הסף:', ask: () => 'מהי תאוצת הטיפוס שמעליה המשא מתרומם?', answer: minClimb,
      hint: 'המשא מתרומם כשהמתיחות גדולה ממשקלו.', how: 'בסף T = M · g, וגם T = m · (g + a).', math: (n) => `aₘᵢₙ = ((${n.M} − ${n.m}) · ${G}) / ${n.m}` }),
    part<Climb>({ weight: 3, ...FORCE, sym: 'T', got: 'המתיחות:', ask: (n) => `הפועל מטפס בתאוצה של ${qty(n.a, 'm/s²')} ביחס לקרקע. מהי המתיחות בחבל?`, answer: climbTension,
      hint: 'החוק השני על הפועל.', how: 'מסה כפול g ועוד התאוצה.', math: (n) => `T = ${n.m} · (${G} + ${n.a})`,
      mistakes: (n) => [{ value: n.M * G, explain: 'המשא כבר לא במנוחה. המתיחות נקבעת לפי התאוצה של הפועל.' }] }),
    part<Climb>({ weight: 4, ...ACCEL, sym: 'a', uses: ['T'], got: 'תאוצת המשא:', ask: () => 'מהי תאוצת המשא?', answer: loadAccel,
      hint: 'אותה מתיחות מושכת את המשא למעלה.', how: 'המתיחות פחות המשקל, חלקי המסה.', math: (n) => `a = (${f(climbTension(n))} − ${n.M} · ${G}) / ${n.M}`,
      mistakes: (n) => [{ value: n.a, explain: 'הפועל זז לאורך החבל, ולכן למשא תאוצה אחרת.' }] }),
  ],
}

export const differentMissions = [
  mission<Hoist>({
    subtopicId: 'newton-15',
    templateId: 'newton-15-hoist',
    sections: hoist,
    title: 'שני שקים, מנוף אחד',
    event: ['המנוף של הכפר מרים גלגלת, ומשני צדי החוט שקים של קמח.', 'צריך לדעת איזה שק יגיע למעלה קודם.'],
    guess: {
      ask: 'שק קל ושק כבד על אותו חוט, ומושכים חזק את הגלגלת. מי מאיץ יותר?',
      options: ['הקל', 'הכבד', 'שניהם אותו דבר'],
      right: 0,
      why: 'על שניהם אותה מתיחות, ולקל פחות מסה להאיץ.',
    },
    text: (n) => `${hoistText(n)} מהי תאוצת השק שמסתו ${qty(n.m2, 'kg')}?`,
    win: 'שני השקים עלו, וידעתם בדיוק מתי לתפוס כל אחד.',
    fail: 'חיכיתם לשק הלא נכון.',
  }),
]

export const differentStages = [
  mission<Board>({
    subtopicId: 'newton-15',
    templateId: 'newton-15-board',
    sections: board,
    title: 'הארגז שנשאר מאחור',
    event: ['מושכים בחוזקה לוח עם ארגז עליו, והארגז לא עומד בקצב.'],
    win: 'תפסתם את הארגז לפני שנפל מקצה הלוח.',
    fail: 'הארגז נפל מאחור.',
  }),
  mission<Mover>({
    subtopicId: 'newton-15',
    templateId: 'newton-15-mover',
    sections: mover,
    title: 'הגלגלת הנעה',
    event: ['כדי לגרור ארגז על שולחן העבודה הרכבתם גלגלת נעה. משהו כאן זז מהר יותר.'],
    win: 'הארגז נעצר בדיוק בקצה השולחן.',
    fail: 'הארגז זז מהר מהצפוי ופגע בגלגלת.',
  }),
  mission<Climb>({
    subtopicId: 'newton-15',
    templateId: 'newton-15-climb',
    sections: climb,
    title: 'הטיפוס על החבל',
    event: ['פועל רוצה להרים משא רק על ידי טיפוס על החבל. זה שלב קשה!'],
    win: 'המשא עלה, והפועל לא ירד אפילו פעם אחת.',
    fail: 'המשא לא זז כמו שחשבתם.',
  }),
]
