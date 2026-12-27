import { G } from '../../src/physics/dynamics'
import { formatNumber as f } from '../../src/questions/engine'
import { mission } from '../../src/story/mission'
import { qty } from '../quantity'
import { part } from '../section'
import { discIntro, discOmega, discScene, frequency, horsesIntro, horsesScene, omega, period, rideIntro, rideScene, speed, turnTime, turnsIntro, turnsScene, type Disc, type Horses, type Ride, type Turns } from './1-period'
import { bendAccel, bendIntro, bendScene, snapFrequency, snapIntro, snapScene, snapSpeed, spinForce, spinIntro, spinOmega, spinScene, whirlForce, whirlIntro, whirlScene, type Bend, type Snap, type Spin, type Whirl } from './2-centripetal'
import { bankIntro, bankScene, bankSpeed, curveFriction, curveIntro, curveScene, gripIntro, gripScene, gripSpeed, swingIntro, swingPeriod, swingRadius, swingScene, type Banked, type Curve, type Grip, type Swing } from './3-flat'
import { angleAt, bothIntro, bothScene, limitIntro, limitRadial, limitScene, limitSpeed, limitTime, omegaAt, radialAt, startAlpha, startIntro, startScene, totalAt, turningIntro, turningScene, type Both, type Limit, type Start, type Turning } from './4-tangential'
import { bucketIntro, bucketScene, crestIntro, crestNormal, crestScene, dipIntro, dipNormal, dipScene, loopBottom, loopGap, loopIntro, loopScene, loopTop, topTension, type Bucket, type Crest, type Dip, type Loop } from './5-vertical'
import { ANGACC, FREQ, PERIOD, PI, THETA, two } from './symbols'

type Sections<N extends Record<string, number>> = NonNullable<Parameters<typeof mission<N>>[0]['sections']>

const METER = { unit: 'מטר', sign: 'm' }
const SECOND = { unit: 'שניות', sign: 's' }
const HERTZ = { unit: 'הרץ', sign: 'Hz' }
const SPEED = { unit: 'מטר לשנייה', sign: 'm/s' }
const ACCEL = { unit: 'מטר לשנייה בריבוע', sign: 'm/s²' }
const FORCE = { unit: 'ניוטון', sign: 'N' }
const OMEGA = { unit: 'רדיאן לשנייה', sign: 'rad/s' }
const ALPHA = { unit: 'רדיאן לשנייה בריבוע', sign: 'rad/s²' }
const RAD = { unit: 'רדיאן', sign: 'rad' }

const turns: Sections<Turns> = {
  intro: turnsIntro,
  whole: 0,
  scene: turnsScene,
  parts: [
    part<Turns>({ weight: 1, ...SECOND, sym: PERIOD, id: 'T', got: 'זמן המחזור:', ask: () => 'מהו זמן המחזור?', answer: period,
      hint: 'כמה שניות נמשך סיבוב אחד?', how: 'הזמן חלקי מספר הסיבובים.', math: (n) => `${PERIOD} = ${n.time} / ${n.turns}` }),
    part<Turns>({ weight: 2, ...HERTZ, sym: FREQ, id: 'f', uses: ['T'], got: 'התדירות:', ask: () => 'מהי תדירות הסיבוב?', answer: frequency,
      hint: 'כמה סיבובים יש בשנייה אחת?', how: 'אחד חלקי זמן המחזור.', math: (n) => `${FREQ} = 1 / ${f(period(n))}` }),
  ],
}
const ride: Sections<Ride> = {
  intro: rideIntro,
  whole: 0,
  scene: rideScene,
  parts: [
    part<Ride>({ weight: 2, ...METER, sym: 'Δs', id: 's', got: 'הדרך בסיבוב אחד:', ask: () => 'איזו דרך עובר הילד בסיבוב אחד?', answer: (n) => two(2 * PI * n.R),
      hint: 'היקף המעגל.', how: 'היקף המעגל.', math: (n) => `Δs = 2 · π · ${n.R}` }),
    part<Ride>({ weight: 3, ...SPEED, sym: 'v', uses: ['s'], got: 'המהירות הקווית:', ask: () => 'מהי מהירותו הקווית של הילד?', answer: (n) => two(speed(n)),
      hint: 'הדרך של סיבוב אחד, בזמן מחזור אחד.', how: 'ההיקף חלקי זמן המחזור.', math: (n) => `v = ${f(2 * PI * n.R)} / ${n.T}`,
      mistakes: (n) => [{ value: omega(n), explain: 'זו המהירות הזוויתית. המהירות הקווית תלויה גם ברדיוס.' }] }),
  ],
}
const horses: Sections<Horses> = {
  intro: horsesIntro,
  whole: 0,
  scene: horsesScene,
  parts: [
    part<Horses>({ weight: 3, ...OMEGA, sym: 'ω', got: 'המהירות הזוויתית:', ask: () => 'מהי המהירות הזוויתית של הסוסים?', answer: (n) => two(omega(n)),
      hint: 'סיבוב שלם הוא 2π רדיאן.', how: 'זווית של סיבוב חלקי זמן המחזור.', math: (n) => `ω = (2 · π) / ${n.T}` }),
    part<Horses>({ weight: 4, ...SPEED, sym: 'Δv', uses: ['ω'], got: 'הפרש המהירויות:', ask: () => 'בכמה גדולה המהירות הקווית של הסוס הרחוק מזו של הקרוב?', answer: (n) => two(omega(n) * (n.r2 - n.r1)),
      hint: 'לשניהם אותה ω.', how: 'ω כפול הפרש הרדיוסים.', math: (n) => `Δv = ${f(omega(n))} · (${n.r2} − ${n.r1})` }),
  ],
}
const disc: Sections<Disc> = {
  intro: discIntro,
  whole: 0,
  scene: discScene,
  parts: [
    part<Disc>({ weight: 3, ...OMEGA, sym: 'ω', got: 'המהירות הזוויתית:', ask: () => 'מהי המהירות הזוויתית של הדיסקה?', answer: (n) => two(discOmega(n)),
      hint: 'סיבובים בדקה, לרדיאנים בשנייה.', how: 'סיבוב הוא 2π, ודקה היא 60 שניות.', math: (n) => `ω = (2 · π · ${n.rpm}) / 60` }),
    part<Disc>({ weight: 4, ...SECOND, sym: 't', uses: ['ω'], got: 'הזמן:', ask: (n) => `תוך כמה זמן מתקדמת נקודה על הדיסקה בזווית של \u2066${n.angle}°\u2069?`, answer: turnTime,
      hint: 'העבירו את הזווית לרדיאנים.', how: 'הזווית ברדיאנים חלקי ω.', math: (n) => `t = ((${n.angle} · π) / 180) / ${f(discOmega(n))}` }),
  ],
}
const bend: Sections<Bend> = {
  intro: bendIntro,
  whole: 0,
  scene: bendScene,
  parts: [
    part<Bend>({ weight: 1, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: () => 'מהי התאוצה הצנטריפטלית של המכונית?', answer: bendAccel,
      hint: 'v² חלקי R.', how: 'המהירות בריבוע חלקי הרדיוס.', math: (n) => `aᵣ = ${n.v}² / ${n.R}`,
      mistakes: () => [{ value: 0, explain: 'גודל המהירות קבוע, אבל הכיוון משתנה. לכן יש תאוצה.' }] }),
    part<Bend>({ weight: 2, ...ACCEL, sym: 'aᵣ₂', uses: ['aᵣ'], got: 'התאוצה במהירות כפולה:', ask: () => 'מה תהיה התאוצה הצנטריפטלית אם המכונית תיסע באותה כיכר במהירות כפולה?', answer: (n) => 4 * bendAccel(n),
      hint: 'המהירות מופיעה בריבוע.', how: 'מהירות כפולה, תאוצה פי 4.', math: (n) => `aᵣ₂ = 4 · ${f(bendAccel(n))}`,
      mistakes: (n) => [{ value: 2 * bendAccel(n), explain: 'המהירות בריבוע, ולכן התאוצה גדלה פי 4.' }] }),
  ],
}
const whirl: Sections<Whirl> = {
  intro: whirlIntro,
  whole: 0,
  scene: whirlScene,
  parts: [
    part<Whirl>({ weight: 2, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: () => 'מהי התאוצה הצנטריפטלית של הכדור?', answer: (n) => (n.v * n.v) / n.R,
      hint: 'v² חלקי R.', how: 'המהירות בריבוע חלקי הרדיוס.', math: (n) => `aᵣ = ${n.v}² / ${n.R}` }),
    part<Whirl>({ weight: 3, ...FORCE, sym: 'T', uses: ['aᵣ'], got: 'המתיחות:', ask: () => 'מהי המתיחות בחוט?', answer: whirlForce,
      hint: 'החוק השני אל המרכז.', how: 'המסה כפול התאוצה.', math: (n) => `T = ${n.m} · ${f((n.v * n.v) / n.R)}` }),
  ],
}
const spin: Sections<Spin> = {
  intro: spinIntro,
  whole: 0,
  scene: spinScene,
  parts: [
    part<Spin>({ weight: 3, ...OMEGA, sym: 'ω', got: 'המהירות הזוויתית:', ask: () => 'מהי המהירות הזוויתית של המשקולת?', answer: (n) => two(spinOmega(n)),
      hint: '2π חלקי זמן המחזור.', how: 'סיבוב שלם חלקי זמן המחזור.', math: (n) => `ω = (2 · π) / ${n.T}` }),
    part<Spin>({ weight: 4, ...FORCE, sym: 'T', uses: ['ω'], got: 'המתיחות:', ask: () => 'מהי המתיחות בחוט?', answer: (n) => two(spinForce(n)),
      hint: 'm · ω² · R.', how: 'החוק השני אל המרכז.', math: (n) => `T = ${n.m} · ${f(spinOmega(n))}² · ${n.R}` }),
  ],
}
const snap: Sections<Snap> = {
  intro: snapIntro,
  scene: snapScene,
  parts: [
    part<Snap>({ weight: 3, ...SPEED, sym: 'v', got: 'המהירות הגדולה ביותר:', ask: () => 'מהי המהירות הקווית הגדולה ביותר שהחוט עומד בה?', answer: (n) => two(snapSpeed(n)),
      hint: 'בגבול, המתיחות היא המקסימלית.', how: 'מבודדים את v מהחוק השני.', math: (n) => `v = √((${n.max} · ${n.R}) / ${n.m})` }),
    part<Snap>({ weight: 4, ...HERTZ, sym: FREQ, id: 'f', uses: ['v'], got: 'התדירות:', ask: () => 'מהי תדירות הסיבוב באותה מהירות?', answer: (n) => two(snapFrequency(n)),
      hint: 'כמה היקפים עוברים בשנייה?', how: 'המהירות חלקי ההיקף.', math: (n) => `${FREQ} = ${f(snapSpeed(n))} / (2 · π · ${n.R})` }),
  ],
}
const curve: Sections<Curve> = {
  intro: curveIntro,
  whole: 0,
  scene: curveScene,
  parts: [
    part<Curve>({ weight: 1, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: () => 'מהי התאוצה הצנטריפטלית של המכונית?', answer: (n) => (n.v * n.v) / n.R,
      hint: 'v² חלקי R.', how: 'המהירות בריבוע חלקי הרדיוס.', math: (n) => `aᵣ = ${n.v}² / ${n.R}` }),
    part<Curve>({ weight: 2, ...FORCE, sym: 'f', uses: ['aᵣ'], got: 'החיכוך:', ask: () => 'מהו כוח החיכוך שפועל על המכונית אל מרכז הסיבוב?', answer: curveFriction,
      hint: 'רק החיכוך פונה אל המרכז.', how: 'המסה כפול התאוצה.', math: (n) => `f = ${n.m} · ${f((n.v * n.v) / n.R)}` }),
  ],
}
const grip: Sections<Grip> = {
  intro: gripIntro,
  scene: gripScene,
  parts: [
    part<Grip>({ weight: 2, ...ACCEL, sym: 'aₘₐₓ', got: 'התאוצה הגדולה ביותר:', ask: () => 'מהי התאוצה הצנטריפטלית הגדולה ביותר שהחיכוך יכול לתת?', answer: (n) => n.mu * G,
      hint: 'החיכוך הגדול ביותר הוא μₛ · m · g.', how: 'המסה מצטמצמת.', math: (n) => `aₘₐₓ = ${f(n.mu)} · ${G}` }),
    part<Grip>({ weight: 3, ...SPEED, sym: 'v', uses: ['aₘₐₓ'], got: 'המהירות הגדולה ביותר:', ask: () => 'מהי המהירות הגדולה ביותר שבה אפשר לעבור את הסיבוב בלי להחליק?', answer: gripSpeed,
      hint: 'v² חלקי R לא יכול לעבור את התאוצה הזאת.', how: 'מבודדים את v.', math: (n) => `v = √(${f(n.mu * G)} · ${n.R})` }),
  ],
}
const swingSpeed = (n: Swing) => Math.sqrt((G * swingRadius(n) * n.sin) / n.cos)
const swing: Sections<Swing> = {
  intro: swingIntro,
  whole: 0,
  scene: swingScene,
  parts: [
    part<Swing>({ weight: 3, ...METER, sym: 'R', got: 'רדיוס הסיבוב:', ask: () => 'מהו רדיוס המעגל שהמושב מתאר?', answer: swingRadius,
      hint: 'הרדיוס הוא הצלע שמול הזווית.', how: 'אורך החבל כפול הסינוס.', math: (n) => `R = ${n.L} · ${n.sin}` }),
    part<Swing>({ weight: 3, ...SPEED, sym: 'v', uses: ['R'], got: 'המהירות:', ask: () => 'מהי מהירותו הקווית של המושב?', answer: (n) => two(swingSpeed(n)),
      hint: 'מחלקים את הציר הרדיאלי בציר האנכי: tan θ = v² / (g · R).', how: 'מבודדים את v.', math: (n) => `v = √((${G} · ${f(swingRadius(n))} · ${n.sin}) / ${n.cos})` }),
    part<Swing>({ weight: 4, ...SECOND, sym: PERIOD, id: 'T', uses: ['R', 'v'], got: 'זמן המחזור:', ask: () => 'מהו זמן המחזור?', answer: (n) => two(swingPeriod(n)),
      hint: 'היקף חלקי מהירות.', how: 'היקף המעגל חלקי המהירות.', math: (n) => `${PERIOD} = (2 · π · ${f(swingRadius(n))}) / ${f(swingSpeed(n))}` }),
  ],
}
const bank: Sections<Banked> = {
  intro: bankIntro,
  scene: bankScene,
  parts: [
    part<Banked>({ weight: 3, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: () => 'מהי התאוצה הצנטריפטלית של המכונית?', answer: (n) => two((G * n.sin) / n.cos),
      hint: 'N · cos θ = m · g, ו־N · sin θ = m · aᵣ.', how: 'מחלקים את המשוואות.', math: (n) => `aᵣ = (${G} · ${n.sin}) / ${n.cos}` }),
    part<Banked>({ weight: 4, ...SPEED, sym: 'v', uses: ['aᵣ'], got: 'המהירות:', ask: () => 'באיזו מהירות נוסעת המכונית?', answer: bankSpeed,
      hint: 'aᵣ = v² / R.', how: 'מבודדים את v.', math: (n) => `v = √(${f((G * n.sin) / n.cos)} · ${n.R})` }),
  ],
}
const start: Sections<Start> = {
  intro: startIntro,
  whole: 0,
  scene: startScene,
  parts: [
    part<Start>({ weight: 1, ...ALPHA, sym: ANGACC, id: 'α', got: 'התאוצה הזוויתית:', ask: () => 'מהי התאוצה הזוויתית של הרץ?', answer: startAlpha,
      hint: 'aₜ חלקי R.', how: 'התאוצה המשיקית חלקי הרדיוס.', math: (n) => `${ANGACC} = ${n.a} / ${n.R}` }),
    part<Start>({ weight: 2, ...OMEGA, sym: 'ω', uses: ['α'], got: 'המהירות הזוויתית:', ask: () => `מהי המהירות הזוויתית שלו כעבור ${qty(10, 's')}?`, answer: (n) => 10 * startAlpha(n),
      hint: 'ω = α · t.', how: 'מתחילים ממנוחה.', math: (n) => `ω = ${f(startAlpha(n))} · 10` }),
  ],
}
const turning: Sections<Turning> = {
  intro: turningIntro,
  scene: turningScene,
  parts: [
    part<Turning>({ weight: 2, ...OMEGA, sym: 'ω', got: 'המהירות הזוויתית:', ask: (n) => `מהי המהירות הזוויתית של הגלגל כעבור ${qty(n.t, 's')}?`, answer: omegaAt,
      hint: 'ω = α · t.', how: 'מתחילים ממנוחה.', math: (n) => `ω = ${n.alpha} · ${n.t}` }),
    part<Turning>({ weight: 3, ...RAD, sym: THETA, id: 'θ', uses: ['ω'], got: 'הזווית:', ask: (n) => `איזו זווית עובר הגלגל ב־${qty(n.t, 's')} הראשונות?`, answer: angleAt,
      hint: 'בתאוצה קבועה, המהירות הממוצעת היא חצי מהסופית.', how: 'המהירות הזוויתית הממוצעת כפול הזמן.', math: (n) => `${THETA} = (${f(omegaAt(n))} · ${n.t}) / 2` }),
  ],
}
const both: Sections<Both> = {
  intro: bothIntro,
  scene: bothScene,
  parts: [
    part<Both>({ weight: 3, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: (n) => `מהי התאוצה הצנטריפטלית כעבור ${qty(n.t, 's')}?`, answer: radialAt,
      hint: 'קודם המהירות באותו רגע.', how: 'המהירות היא a כפול t, ומציבים ב־v² / R.', math: (n) => `aᵣ = (${n.a} · ${n.t})² / ${n.R}` }),
    part<Both>({ weight: 4, ...ACCEL, sym: 'a', uses: ['aᵣ'], got: 'התאוצה הכוללת:', ask: () => 'מה גודל התאוצה הכוללת באותו רגע?', answer: totalAt,
      hint: 'שתי התאוצות מאונכות.', how: 'פיתגורס.', math: (n) => `a = √(${f(radialAt(n))}² + ${n.a}²)`,
      mistakes: (n) => [{ value: radialAt(n) + n.a, explain: 'התאוצות מאונכות זו לזו, ולכן לא מחברים אותן ישר.' }] }),
  ],
}
const limit: Sections<Limit> = {
  intro: limitIntro,
  scene: limitScene,
  parts: [
    part<Limit>({ weight: 3, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית בגבול:', ask: () => 'מהי התאוצה הצנטריפטלית ברגע שבו המכונית מתחילה להחליק?', answer: limitRadial,
      hint: 'התאוצה הכוללת מגיעה ל־μₛ · g.', how: 'פיתגורס, מהכוללת אל הצנטריפטלית.', math: (n) => `aᵣ = √((${f(n.mu)} · ${G})² − ${n.a}²)` }),
    part<Limit>({ weight: 4, ...SPEED, sym: 'v', uses: ['aᵣ'], got: 'המהירות:', ask: () => 'מהי מהירות המכונית באותו רגע?', answer: limitSpeed,
      hint: 'aᵣ = v² / R.', how: 'מבודדים את v.', math: (n) => `v = √(${f(limitRadial(n))} · ${n.R})` }),
    part<Limit>({ weight: 4, ...SECOND, sym: 't', uses: ['v'], got: 'הזמן:', ask: () => 'כעבור כמה זמן מתחילת התנועה תתחיל המכונית להחליק?', answer: limitTime,
      hint: 'תנועה ממנוחה בתאוצה משיקית קבועה.', how: 'המהירות חלקי התאוצה המשיקית.', math: (n) => `t = ${f(limitSpeed(n))} / ${n.a}` }),
  ],
}
const dip: Sections<Dip> = {
  intro: dipIntro,
  whole: 0,
  scene: dipScene,
  parts: [
    part<Dip>({ weight: 1, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: () => 'מהי התאוצה הצנטריפטלית של הקרון בתחתית?', answer: (n) => (n.v * n.v) / n.R,
      hint: 'v² חלקי R.', how: 'המהירות בריבוע חלקי הרדיוס.', math: (n) => `aᵣ = ${n.v}² / ${n.R}` }),
    part<Dip>({ weight: 2, ...FORCE, sym: 'N', uses: ['aᵣ'], got: 'הנורמל:', ask: () => 'מהו הכוח שהמסילה מפעילה על הקרון?', answer: dipNormal,
      hint: 'N פחות המשקל, אל המרכז.', how: 'המסה כפול g ועוד aᵣ.', math: (n) => `N = ${n.m} · (${G} + ${f((n.v * n.v) / n.R)})`,
      mistakes: (n) => [{ value: n.m * G, explain: 'זה הנורמל במנוחה.' }] }),
  ],
}
const crest: Sections<Crest> = {
  intro: crestIntro,
  whole: 0,
  scene: crestScene,
  parts: [
    part<Crest>({ weight: 2, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: () => 'מהי התאוצה הצנטריפטלית של הקרון בראש הגבעה?', answer: (n) => (n.v * n.v) / n.R,
      hint: 'v² חלקי R.', how: 'המהירות בריבוע חלקי הרדיוס.', math: (n) => `aᵣ = ${n.v}² / ${n.R}` }),
    part<Crest>({ weight: 3, ...FORCE, sym: 'N', uses: ['aᵣ'], got: 'הנורמל:', ask: () => 'מהו הכוח שהמסילה מפעילה על הקרון?', answer: crestNormal,
      hint: 'המרכז למטה: המשקל פחות N.', how: 'המסה כפול g פחות aᵣ.', math: (n) => `N = ${n.m} · (${G} − ${f((n.v * n.v) / n.R)})` }),
  ],
}
const bucket: Sections<Bucket> = {
  intro: bucketIntro,
  whole: 0,
  scene: bucketScene,
  parts: [
    part<Bucket>({ weight: 3, ...ACCEL, sym: 'aᵣ', got: 'התאוצה הצנטריפטלית:', ask: (n) => `מהירות הדלי בנקודה העליונה ${qty(n.v, 'm/s')}. מהי התאוצה הצנטריפטלית שלו שם?`, answer: (n) => (n.v * n.v) / n.R,
      hint: 'v² חלקי R.', how: 'המהירות בריבוע חלקי הרדיוס.', math: (n) => `aᵣ = ${n.v}² / ${n.R}` }),
    part<Bucket>({ weight: 4, ...FORCE, sym: 'T', uses: ['aᵣ'], got: 'המתיחות:', ask: () => 'מהי המתיחות בחבל בנקודה העליונה?', answer: topTension,
      hint: 'בראש גם המשקל פונה אל המרכז.', how: 'המסה כפול aᵣ פחות g.', math: (n) => `T = ${n.m} · (${f((n.v * n.v) / n.R)} − ${G})` }),
  ],
}
const loop: Sections<Loop> = {
  intro: loopIntro,
  whole: 0,
  scene: loopScene,
  parts: [
    part<Loop>({ weight: 3, ...FORCE, sym: 'N₁', got: 'הכוח בתחתית:', ask: () => 'מהו הכוח שהמסילה מפעילה על הקרון בתחתית הלולאה?', answer: loopBottom,
      hint: 'N פחות המשקל, אל המרכז.', how: 'החוק השני בתחתית.', math: (n) => `N₁ = ${n.m} · (${n.u}² / ${n.R} + ${G})` }),
    part<Loop>({ weight: 4, ...FORCE, sym: 'N₂', got: 'הכוח בראש:', ask: () => 'מהו הכוח שהמסילה מפעילה על הקרון בראש הלולאה?', answer: loopTop,
      hint: 'בראש גם המשקל פונה אל המרכז.', how: 'החוק השני בראש.', math: (n) => `N₂ = ${n.m} · (${n.w}² / ${n.R} − ${G})` }),
    part<Loop>({ weight: 4, ...FORCE, sym: 'ΔN', uses: ['N₁', 'N₂'], got: 'ההפרש:', ask: () => 'בכמה גדול הכוח בתחתית מהכוח בראש?', answer: loopGap,
      hint: 'מחסרים.', how: 'ההפרש.', math: (n) => `ΔN = ${f(loopBottom(n))} − ${f(loopTop(n))}` }),
  ],
}

/** המשימה הגדולה של כל תת נושא */
export const circleMissions = [
  mission<Ride>({
    subtopicId: 'circle-1', templateId: 'circle-1-speed', sections: ride,
    title: 'הקרוסלה הראשונה',
    event: ['הכפר ניצל, ועכשיו מקימים יריד. הקרוסלה הישנה יוצאת מהמחסן.', 'לפני שהילדים עולים עליה צריך לדעת כמה מהר היא מסיעה אותם.'],
    guess: { ask: 'שני ילדים בקרוסלה, אחד ליד המרכז ואחד בקצה. מי נוסע מהר יותר?', options: ['זה שבקצה', 'זה שליד המרכז', 'שניהם אותו דבר'], right: 0, why: 'באותו זמן הוא עובר מעגל גדול יותר.' },
    text: (n) => `${rideIntro(n)} מהי מהירותו הקווית של הילד?`,
    win: 'הקרוסלה מכוילת, והילדים כבר בתור.',
    fail: 'הקרוסלה יצאה מהירה מדי, והכובעים עפו לכל הכיוונים.',
  }),
  mission<Whirl>({
    subtopicId: 'circle-2', templateId: 'circle-2-force', sections: whirl,
    title: 'הכדור שעל החוט',
    event: ['בדוכן המשחקים מסובבים כדור על שולחן חלק.', 'צריך לבחור חוט שלא ייקרע.'],
    guess: { ask: 'החוט נקרע באמצע הסיבוב. לאן יעוף הכדור?', options: ['ישר, בכיוון המשיק', 'החוצה, הרחק מהמרכז', 'ימשיך במעגל'], right: 0, why: 'בלי כוח אל המרכז אין שינוי כיוון.' },
    text: (n) => `${whirlIntro(n)} מהי המתיחות בחוט?`,
    win: 'החוט מחזיק, והדוכן נפתח.',
    fail: 'החוט פקע, והכדור נחת בדוכן הגבינות.',
  }),
  mission<Grip>({
    subtopicId: 'circle-3', templateId: 'circle-3-grip', sections: grip,
    title: 'הסיבוב בכניסה ליריד',
    event: ['משאיות עם דוכנים מגיעות ליריד, ובכניסה יש סיבוב חד.', 'צריך לשים שלט מהירות.'],
    guess: { ask: 'משאית כבדה פי 2 ממכונית, על אותו כביש ובאותו סיבוב. למי מותר לנסוע מהר יותר?', options: ['לשתיהן אותה מהירות', 'למשאית', 'למכונית'], right: 0, why: 'גם החיכוך וגם הכוח הדרוש גדלים עם המסה.' },
    text: (n) => `${gripIntro(n)} מהי המהירות הגדולה ביותר שבה אפשר לעבור את הסיבוב בלי להחליק?`,
    win: 'השלט במקום, וכל המשאיות נכנסו בשלום.',
    fail: 'משאית הממתקים החליקה אל הגדר.',
  }),
  mission<Both>({
    subtopicId: 'circle-4', templateId: 'circle-4-total', sections: both,
    title: 'מרוץ הפתיחה',
    event: ['היריד נפתח במרוץ מכוניות על מסלול עגול.', 'צריך לדעת כמה חזק הצמיגים צריכים לאחוז.'],
    guess: { ask: 'מכונית מאיצה על מסלול עגול. לאן פונה התאוצה שלה?', options: ['בין המרכז לכיוון הנסיעה', 'ישר אל המרכז', 'ישר בכיוון הנסיעה'], right: 0, why: 'יש תאוצה אל המרכז וגם תאוצה לאורך המסלול.' },
    text: (n) => `${bothIntro(n)} מה גודל התאוצה הכוללת של המכונית כעבור ${qty(n.t, 's')}?`,
    win: 'המרוץ עבר בלי החלקה אחת.',
    fail: 'המכונית יצאה מהמסלול אל ערימת הקש.',
  }),
  mission<Bucket>({
    subtopicId: 'circle-5', templateId: 'circle-5-bucket', sections: bucket,
    title: 'הדלי שלא נשפך',
    event: ['להטוטן מסובב דלי מים מעל הראש, וכולם מחכים לראות אם יירטב.', 'אתם אחראים לחבל.'],
    guess: { ask: 'דלי מסתובב במעגל אנכי. איפה המתיחות בחבל גדולה יותר?', options: ['בתחתית', 'בראש', 'אותו דבר'], right: 0, why: 'בתחתית החבל גם נושא את המשקל וגם מושך אל המרכז.' },
    text: (n) => `${bucketIntro(n)} מהירות הדלי בנקודה העליונה ${qty(n.v, 'm/s')}. מהי המתיחות בחבל באותה נקודה?`,
    win: 'אף טיפה לא נשפכה.',
    fail: 'הלהטוטן קיבל מקלחת.',
  }),
]

const side = <N extends Record<string, number>>(subtopic: number, id: string, sections: Sections<N>, title: string, event: string, win: string, fail: string) =>
  mission<N>({ subtopicId: `circle-${subtopic}`, templateId: id, sections, title, event: [event], win, fail })

export const circleStages = [
  side<Turns>(1, 'circle-1-turns', turns, 'סופרים סיבובים', 'בודקים את מנוע הקרוסלה עם שעון עצר.', 'המנוע עובד בקצב קבוע.', 'ספרתם לא נכון, והמוזיקה יצאה מהקצב.'),
  side<Horses>(1, 'circle-1-horses', horses, 'שני סוסים', 'שני ילדים מתווכחים איזה סוס בקרוסלה מהיר יותר.', 'הוויכוח נגמר, והם עלו על הסוסים.', 'הוויכוח רק התחמם.'),
  side<Disc>(1, 'circle-1-disc', disc, 'גלגל המזל', 'בדוכן ההגרלות מסתובבת דיסקה גדולה. זה שלב קשה!', 'ידעתם בדיוק איפה הסימון יהיה.', 'הסימון לא היה איפה שציפיתם.'),
  side<Bend>(2, 'circle-2-accel', bend, 'הכיכר', 'בדרך ליריד עוברים בכיכר.', 'עברתם את הכיכר, ואף ארגז לא זז.', 'הארגזים נזרקו לדופן.'),
  side<Spin>(2, 'circle-2-period', spin, 'שעון עצר ומשקולת', 'אין מד מהירות, רק שעון. אפשר לחשב את המתיחות מזמן המחזור.', 'החוט שבחרתם מתאים בדיוק.', 'בחרתם חוט לא מתאים.'),
  side<Snap>(2, 'circle-2-snap', snap, 'עד שהחוט נקרע', 'בתחרות מסובבים כדור הכי מהר שאפשר, בלי לקרוע את החוט. זה שלב קשה!', 'עצרתם רגע לפני הקריעה.', 'החוט נקרע, והכדור עף אל השדה.'),
  side<Curve>(3, 'circle-3-curve', curve, 'העגלה בסיבוב', 'משלוח הדגלים בדרך, והדרך מתפתלת.', 'המשלוח הגיע שלם.', 'הדגלים נשפכו בסיבוב.'),
  side<Swing>(3, 'circle-3-swing', swing, 'הנדנדה המעופפת', 'תולים את המושבים של הנדנדה המסתובבת.', 'המושבים מסתובבים בלי להתנגש.', 'שני מושבים נפגשו באוויר.'),
  side<Banked>(3, 'circle-3-bank', bank, 'הסיבוב המוגבה', 'בונים מסלול מוגבה לאופניים ולמכוניות. זה שלב קשה!', 'המסלול עובד גם כשהוא רטוב.', 'ההגבהה לא התאימה למהירות.'),
  side<Start>(4, 'circle-4-alpha', start, 'סיבוב חימום', 'לפני המרוץ רץ אחד מתחמם על המסלול העגול.', 'החימום עבר בהצלחה.', 'הרץ לא הבין את ההוראות.'),
  side<Turning>(4, 'circle-4-angle', turning, 'הגלגל הענק מתעורר', 'הגלגל הענק מתחיל לזוז, לאט בהתחלה.', 'הגלגל נעצר בדיוק בתחנה.', 'התא נעצר באמצע האוויר.'),
  side<Limit>(4, 'circle-4-limit', limit, 'על קצה האחיזה', 'נהגת המרוצים רוצה לדעת כמה זמן אפשר להמשיך להאיץ. זה שלב קשה!', 'היא הרפתה מהדוושה בדיוק בזמן.', 'הצמיגים איבדו אחיזה.'),
  side<Dip>(5, 'circle-5-dip', dip, 'תחתית השקע', 'ברכבת ההרים יש שקע, והמסילה צריכה להחזיק.', 'המסילה מחזיקה.', 'המסילה התעקמה.'),
  side<Crest>(5, 'circle-5-crest', crest, 'ראש הגבעה', 'בראש הגבעה של רכבת ההרים הנוסעים מרגישים קלים.', 'כולם נשארו במושבים, עם פרפרים בבטן.', 'הכובעים נשארו באוויר.'),
  side<Loop>(5, 'circle-5-loop', loop, 'הלולאה', 'המתקן הגדול של היריד: לולאה שלמה. זה שלב קשה!', 'הקרון השלים את הלולאה, והקהל מוחא כפיים.', 'הבדיקה נכשלה, והלולאה נשארת סגורה היום.'),
]
