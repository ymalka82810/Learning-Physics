import { Apple, Arrow, FLOOR, Floor, Label, moved, Newton, part, Truck, Wheel, type Scene } from './sketch'

const line = (points: [number, number][]) => `M${points.map((p) => p.join(' ')).join('L')}`

/** סימנים שנשארים על הרצפה כל פרק זמן שווה. המרווחים ביניהם מראים את המהירות. */
const marks = (at: (t: number) => number, t: number, every: number) =>
  Array.from({ length: Math.floor(t / every + 1e-9) + 1 }, (_, i) => <circle key={i} className="dot" cx={at(i * every)} cy={FLOOR + 18} r="3.5" />)

/** פרה כדורית, כמו שפיזיקאים אוהבים */
const Cow = ({ x }: { x: number }) => (
  <g>
    <path d={`M${x - 10} ${FLOOR - 8}v8M${x + 10} ${FLOOR - 8}v8M${x + 23} ${FLOOR - 32}q10 2 6 14`} />
    <circle className="paper" cx={x} cy={FLOOR - 28} r="23" />
    <path className="ink" d={`M${x + 4} ${FLOOR - 46}q14 2 10 12-12 4-10-12zM${x - 2} ${FLOOR - 20}q12-6 14 4-8 8-14-4z`} />
    <path d={`M${x - 20} ${FLOOR - 48}l-3-8M${x - 11} ${FLOOR - 50}l1-8`} />
    <circle className="ink" cx={x - 14} cy={FLOOR - 36} r="1.5" />
    <ellipse className="paper" cx={x - 20} cy={FLOOR - 27} rx="7" ry="5" />
  </g>
)

/** סצנה לכל תת נושא. כל תנועה מחושבת מהנוסחה שלה ולא מצוירת לפי העין. */
export const scenes: Record<string, Scene> = {
  // קטר שעובר שלטים: אותה מהירות, בשתי יחידות
  'units-1': {
    formula: '36 km/h = 10 m/s',
    draw: (t) => {
      const x = 30 + 84 * t
      return (
        <>
          <Floor />
          {[60, 140, 220, 300].map((post, i) => (
            <g key={post}>
              <path d={`M${post} ${FLOOR}v-12`} />
              {x > post && <Label x={post} y={FLOOR + 30}>{`${(i + 1) * 10} m`}</Label>}
            </g>
          ))}
          <Truck x={x} />
          <Newton x={x - 46} y={FLOOR - 50} size={1.1} />
        </>
      )
    },
  },
  // ניוטון והתפוח נופלים מאותו גובה, ומגיעים יחד
  'fall-1': {
    formula: 'h = (g · t²) / 2',
    draw: (t) => {
      const drop = Math.min(112, moved(0, 50, t))
      return (
        <>
          <Floor />
          <path d="M20 48h200" />
          <Newton x={90} y={48 + drop} hair={-20 * part(t, 0.2, 1)} arm={-70} />
          <Apple x={180} y={40 + drop} />
          <Arrow x={220} y={60} dy={Math.min(2.1, t) * 34} color="blue" label="g" />
        </>
      )
    },
  },
  // תפוח נזרק ישר למעלה, עוצר בשיא וחוזר ליד
  'fall-2': {
    formula: 'v = v₀ − g · t',
    draw: (t) => {
      const s = Math.min(t, 2.6)
      const y = 138 - moved(130, -100, s)
      const speed = 130 - 100 * s
      return (
        <>
          <Floor />
          <Newton x={90} arm={-50} />
          <path className="dashed" d="M60 53h200" />
          <Apple x={160} y={y} />
          <Arrow x={190} y={y} dy={-speed * 0.3} color="blue" label="v" />
        </>
      )
    },
  },
  // ניוטון מגלגל תפוח מהצוק, ואחד נשמט לצידו. שניהם באותו גובה בכל רגע
  'fall-3': {
    formula: 'Δx = v₀ · t',
    draw: (t) => {
      const s = Math.min(t, 2)
      const y = 46 + moved(0, 53, s)
      return (
        <>
          <Floor />
          <path className="tint" d={`M6 56h74v${FLOOR - 56}H6z`} />
          <Newton x={48} y={56} size={1.1} arm={-20} />
          <Apple x={96 + 90 * s} y={y} />
          <Apple x={96} y={y} />
          <path className="dashed" d={`M96 ${y}H${96 + 90 * s}`} />
          <Arrow x={96 + 90 * s} y={y - 16} dx={40} color="blue" label="v₀" />
        </>
      )
    },
  },
  // סולם שנשען על קיר: הגובה הוא הניצב שמול הזווית
  'math-1': {
    formula: 'sinθ = y / r',
    draw: (t) => {
      const go = part(t, 0.2, 1.8)
      const [x, y] = [70 + 150 * go, FLOOR - 112 * go]
      return (
        <>
          <Floor />
          <path d={`M220 ${FLOOR}V36`} />
          <path d={`M70 ${FLOOR}L${x} ${y}M84 ${FLOOR}L${x + 14} ${y}`} />
          <path className="dashed" d={`M70 ${FLOOR + 8}H220`} />
          {go === 1 && <Arrow x={240} y={FLOOR} dy={-112} color="blue" label="y" />}
          <Label x={104} y={FLOOR - 8}>θ</Label>
          <Label x={140} y={90}>r</Label>
          <Newton x={46} arm={-40 * go} />
        </>
      )
    },
  },
  // חץ אחד באלכסון, ושני הרכיבים שלו
  'math-2': {
    formula: 'F = √(Fₓ² + Fᵧ²)',
    draw: (t) => {
      const grow = part(t, 0.2, 1.2)
      const split = part(t, 1.4, 2.4)
      return (
        <>
          <Floor />
          <Newton x={50} arm={-30} />
          <Arrow x={90} y={150} dx={150 * grow} dy={-105 * grow} label="F" />
          <Arrow x={90} y={150} dx={150 * split} color="blue" label="Fₓ" />
          <Arrow x={90} y={150} dy={-105 * split} color="green" label="Fᵧ" />
          {split === 1 && <path className="dashed" d="M240 45V150M240 45H90" />}
        </>
      )
    },
  },
  // תפוח נבעט באלכסון: קדימה בקצב קבוע, ולמעלה ולמטה בתאוצה
  'fall-4': {
    formula: 'Δx = vₓ · t₂',
    draw: (t) => {
      const at = (s: number): [number, number] => [56 + 100 * s, FLOOR - 8 - moved(196, -156.8, s)]
      const s = Math.min(t, 2.5)
      const [x, y] = at(s)
      return (
        <>
          <Floor />
          <Newton x={30} arm={-40} />
          {s > 0 && <path className="dashed" d={line(Array.from({ length: 21 }, (_, i) => at((s * i) / 20)))} />}
          <Apple x={x} y={y} />
          <Arrow x={x} y={y - 14} dx={34} color="blue" label="vₓ" />
        </>
      )
    },
  },
  // קפיץ שנמתח ומתנדנד עד שנרגע
  'newton-14': {
    formula: 'F = k · Δℓ',
    draw: (t) => {
      const stretch = 44 * (1 - Math.exp(-2 * t) * Math.cos(7 * t))
      const end = 74 + stretch
      const step = (end - 34) / 8
      return (
        <>
          <path d="M100 20h120M112 20l8-9M142 20l8-9M172 20l8-9M202 20l8-9" />
          <path d={`M160 20v8${Array.from({ length: 8 }, (_, i) => `L${160 + (i % 2 ? -14 : 14)} ${28 + step * (i + 0.5)}`).join('')}L160 ${end}`} />
          <Apple x={160} y={end + 14} size={1.6} />
          <path className="dashed" d="M96 74h50" />
          <Arrow x={104} y={74} dy={stretch} color="blue" label="Δℓ" />
          <Newton x={252} y={176} arm={-20} />
        </>
      )
    },
  },
  // שני תפוחים על אותה גלגלת, הקל עולה מהר יותר
  'newton-15': {
    formula: 'ΣF = m · a',
    draw: (t) => {
      const fast = moved(0, 40, Math.min(t, 1.8))
      const slow = fast * 0.4
      return (
        <>
          <Floor />
          <circle cx={160} cy={44} r={20} />
          <path d={`M160 4v20M140 44V${150 - fast}M180 44V${150 - slow}`} />
          <Apple x={140} y={166 - fast} size={1.2} />
          <Apple x={180} y={172 - slow} size={1.8} />
          <Arrow x={160} y={24} dy={-18} label="F" />
          <Newton x={252} arm={-30} />
        </>
      )
    },
  },
  'newton-10': {
    formula: 'fₛ ≤ μₛ · N',
    draw: (t) => {
      const go = part(t, 1.8, 2.8)
      const x = 190 + 60 * go * go
      return (
        <>
          <Floor />
          <path className="tint" d={`M${x - 24} ${FLOOR - 56}h48v56h-48z`} />
          <Newton x={x - 44} lean={12} />
          <Arrow x={x - 24} y={82} dx={30 + 40 * part(t, 0, 1.8)} />
          <Arrow x={x + 24} y={82} dx={-(30 + 40 * part(t, 0, 1.8)) * (go > 0 ? 0.6 : 1)} color="blue" />
        </>
      )
    },
  },
  'newton-11': {
    formula: 'a = μₛ · g',
    draw: (t) => {
      const x = 110 + moved(0, 30, t)
      return (
        <>
          <Floor />
          <Truck x={x}>
            <Apple x={x - 52} y={FLOOR - 60} />
          </Truck>
          <Arrow x={x - 52} y={70} dx={16 + 8 * t} color="blue" label="a" />
        </>
      )
    },
  },
  'newton-12': {
    formula: 'F − m · g · sinθ = m · a',
    draw: (t) => {
      const s = moved(0, 26, t)
      return (
        <>
          <Floor />
          <path d={`M30 ${FLOOR}L290 60V${FLOOR}`} />
          <Newton x={60 + s} y={FLOOR - 12 - s * 0.385} lean={-10} />
          <Arrow x={90 + s} y={FLOOR - 50 - s * 0.385} dx={50} dy={-19} label="F" />
        </>
      )
    },
  },
  'newton-13': {
    formula: 'T = m · a',
    draw: (t) => {
      const x = 60 + moved(0, 24, t)
      return (
        <>
          <Floor />
          {[0, 60, 120].map((d) => (
            <g key={d}>
              <path className="tint" d={`M${x + d} ${FLOOR - 34}h34v22h-34z`} />
              <Wheel x={x + d + 8} rolled={x} />
              <Wheel x={x + d + 26} rolled={x} />
              {d < 120 && <path d={`M${x + d + 34} ${FLOOR - 22}h26`} />}
            </g>
          ))}
          <Arrow x={x + 154} y={FLOOR - 24} dx={40} label="F" />
          <Newton x={x + 17} y={FLOOR - 34} size={1.1} hair={-8 * t} />
        </>
      )
    },
  },
  // הולכים קדימה a וחוזרים b, והחץ מראה כמה באמת התרחקו
  'velocity-1': {
    formula: 'Δx = x₂ − x₁',
    draw: (t) => {
      const [start, a, b] = [40, 220, 100]
      const [there, back] = [a * part(t, 0.1, 1.4), b * part(t, 1.4, 2)]
      const share = part(t, 2.1, 2.5)
      const x = start + there - back
      return (
        <>
          <Floor />
          <path className="dashed" d={`M${start} ${FLOOR}V40`} />
          <path d={`M${start + a} ${FLOOR}V112l18 8-18 8`} />
          <Newton x={x} step={there + back} left={back > 0} />
          <Arrow x={start} y={84} dx={there} color="blue" />
          {there > 40 && <Label x={start + there / 2} y={76}>a</Label>}
          <Arrow x={start + a} y={66} dx={-back} color="green" />
          {back > 30 && <Label x={start + a - back / 2} y={58}>b</Label>}
          <Arrow x={start} y={40} dx={(a - b) * share} label={share === 1 ? 'Δx' : undefined} />
        </>
      )
    },
  },
  // מהירות קבועה: אותו מרווח בכל פרק זמן
  'velocity-2': {
    formula: 'v = Δx / t',
    draw: (t) => {
      const at = (s: number) => 20 + 74 * s
      const x = at(t)
      return (
        <>
          <Floor />
          {marks(at, t, 0.5)}
          <Truck x={x + 40}>
            <Newton x={x - 14} y={FLOOR - 50} size={1.1} hair={-8 + 4 * Math.sin(t * 20)} />
          </Truck>
          <Arrow x={x + 6} y={48} dx={46} color="blue" label="v" />
        </>
      )
    },
  },
  // ניוטון מטפס בסולם, והגרף מצייר את הגובה שלו
  'velocity-3': {
    formula: 'v = (x₂ − x₁) / (t₂ − t₁)',
    draw: (t) => {
      const height = (s: number) => 100 * part(s, 0.2, 1.2) - 60 * part(s, 1.8, 2.6)
      const point = (s: number): [number, number] => [120 + 62 * s, FLOOR - height(s)]
      const now = point(t)
      const trail = [0, 0.2, 1.2, 1.8, 2.6].filter((s) => s < t).map(point)
      return (
        <>
          <Floor />
          <path d={`M34 ${FLOOR}V30M58 ${FLOOR}V30M34 144h24M34 128h24M34 112h24M34 96h24M34 80h24M34 64h24M34 48h24`} />
          <path d={`M120 ${FLOOR}V28M115 36l5-9 5 9M302 ${FLOOR - 5}l9 5-9 5`} />
          <Label x={136} y={36}>x</Label>
          <Label x={302} y={148}>t</Label>
          <path className="dashed" d={`M60 ${now[1]}H${now[0]}`} />
          <path className="blue" d={line([...trail, now])} />
          <circle className="apple" cx={now[0]} cy={now[1]} r="5" />
          <Newton x={44} y={now[1]} size={1.2} step={height(t) * 2} arm={-40} />
        </>
      )
    },
  },
  // שתי רכבות על שתי מסילות. הדגל מתנופף בדיוק כשהחזיתות נפגשות
  'velocity-4': {
    formula: 't = d / (v₁ + v₂)',
    draw: (t) => {
      const [a, b] = [20 + 84 * t, 300 - 56 * t]
      const met = 280 / (84 + 56)
      const flag = part(t, met, met + 0.25)
      const spot = 20 + 84 * met
      const train = (x: number, y: number, way: 1 | -1, color: string) => (
        <g transform={`translate(${x} ${y}) scale(${way} 1)`}>
          <path className={color} d="M0-8v-16h-20v-14h-16v30zM-5-24v-10h-7v10M-40-8v-24h-42v24zM-40-14h4M-32-32h7v7h-7z" />
          <circle className="paper" cx="-26" cy="-6" r="6" />
          <circle className="paper" cx="-52" cy="-6" r="6" />
          <circle className="paper" cx="-70" cy="-6" r="6" />
        </g>
      )
      return (
        <>
          <Floor y={112} />
          {train(b, 112, -1, 'tint')}
          <Floor y={168} />
          {train(a, 168, 1, 'tint warm')}
          <path className="dashed" d={`M${spot} 60V168`} />
          {flag > 0 && (
            <g className="red">
              <path d={`M${spot} 60V${60 - 34 * flag}h${26 * flag}l-7 8 7 8H${spot}`} />
            </g>
          )}
          <Arrow x={a - 60} y={122} dx={42} color="red" />
          <Arrow x={b + 60} y={66} dx={-28} color="blue" />
        </>
      )
    },
  },
  // מתחילים ממנוחה: המרווחים גדלים 1, 3, 5, 7
  'velocity-5': {
    formula: 'v = v₀ + a · t',
    draw: (t) => {
      const at = (s: number) => 24 + moved(0, 46, s)
      const x = at(t)
      return (
        <>
          <Floor />
          {marks(at, t, 0.5)}
          <path className="tint" d={`M${x - 26} ${FLOOR - 8}v-14h14l8-13h22l10 13h12v14z`} />
          <Wheel x={x - 12} rolled={x} />
          <Wheel x={x + 24} rolled={x} />
          <Newton x={x + 6} y={FLOOR - 34} size={1.1} hair={-14 * t} arm={-60} />
          <Arrow x={x} y={62} dx={23 * t} color="blue" label="v" />
        </>
      )
    },
  },
  // השטח שמתחת לגרף מתמלא, והוא ההעתק
  'velocity-6': {
    formula: 'Δx = v · t',
    draw: (t) => {
      const now = part(t, 0.2, 2.4) * 220
      const height = (x: number) => 90 * Math.min(1, x / 70) - 90 * part(x, 150, 220)
      const points = [0, 70, 150].filter((x) => x < now).concat(now).map((x): [number, number] => [60 + x, FLOOR - height(x)])
      return (
        <>
          <path className="fill" d={`${line(points)}V${FLOOR}H60z`} />
          <path d={`M60 ${FLOOR}V28M55 36l5-9 5 9M50 ${FLOOR}h258M299 ${FLOOR - 5}l9 5-9 5`} />
          <path className="blue" d={line(points)} />
          <Label x={42} y={38}>v</Label>
          <Label x={304} y={182}>t</Label>
          {t > 1.4 && <Label x={168} y={126}>Δx</Label>}
          <Newton x={60 + now} y={FLOOR - height(now)} size={1.1} step={now * 1.4} />
        </>
      )
    },
  },
  // בלימה בתאוצה קבועה, שנגמרת רגע לפני הפרה
  'velocity-7': {
    formula: 'v² = v₀² + 2 · a · Δx',
    draw: (t) => {
      const stop = 2.3
      const s = Math.min(t, stop)
      const [v, a] = [140, -140 / stop]
      const x = 74 + moved(v, a, s)
      const speed = v + a * s
      return (
        <>
          <Floor />
          <Cow x={274} />
          <Truck x={x}>
            <path d={`M74 ${FLOOR + 6}H${Math.max(74, x - 20)}`} className="dashed" />
          </Truck>
          <Arrow x={x - 40} y={84} dx={speed * 0.4} color="blue" label="v" />
          {t < stop && <Arrow x={x - 40} y={60} dx={-38} label="a" />}
          {t >= stop && <Label x={274} y={92}>!?</Label>}
        </>
      )
    },
  },
  // משיכת חבל: השקול לצד החזק, והכול מאיץ אליו
  'newton-1': {
    formula: 'ΣF = F₁ − F₂',
    draw: (t) => {
      const go = moved(0, 18, Math.max(0, t - 0.8))
      const x = 150 + go
      const pull = Math.min(1, t / 0.4)
      return (
        <>
          <Floor />
          <path d={`M${x - 88} ${FLOOR - 28}H${x + 88}`} />
          <path className="tint warm" d={`M${x - 34} ${FLOOR}v-34q0-6 6-6h6v18h44v-18h6q6 0 6 6v34zM${x - 22} ${FLOOR - 22}v-24h44v24z`} />
          <Newton x={x - 88} left={false} step={go} lean={-14 * pull} arm={4} />
          <Newton x={x + 92} left step={go} lean={-26 * pull} arm={4} />
          <Arrow x={x + 36} y={86} dx={62 * pull} color="blue" label="F₁" />
          <Arrow x={x - 36} y={86} dx={-32 * pull} color="blue" label="F₂" />
          {t > 0.8 && <Arrow x={x - 15} y={50} dx={30} label="ΣF" />}
        </>
      )
    },
  },
  // חץ לכל כוח, אחד אחרי השני, והם מתאזנים
  'newton-2': {
    formula: 'W = m · g',
    draw: (t) => {
      const grow = (from: number) => part(t, from, from + 0.35)
      return (
        <>
          <Floor y={140} />
          <path className="paper" d="M130 84h60v56h-60z" />
          <Arrow x={160} y={112} dy={60 * grow(0.3)} label="W" />
          <Arrow x={160} y={84} dy={-60 * grow(0.9)} color="green" label="N" />
          <Arrow x={190} y={112} dx={62 * grow(1.5)} color="blue" label="F" />
          <Arrow x={130} y={132} dx={-62 * grow(2.1)} label="f" />
          <Newton x={36} y={140} arm={-20 - 30 * Math.abs(Math.sin(t * 4))} />
        </>
      )
    },
  },
  // המנוע נכבה, והחללית ממשיכה באותה מהירות
  'newton-3': {
    formula: 'ΣF = 0',
    draw: (t) => {
      const burn = 0.7
      const x = 50 + moved(0, 140, Math.min(t, burn)) + 98 * Math.max(0, t - burn)
      return (
        <>
          <path className="dots" d="M30 40h.1M90 24h.1M150 60h.1M214 28h.1M284 52h.1M52 160h.1M122 180h.1M190 158h.1M262 176h.1M20 100h.1M300 120h.1" />
          <circle className="tint" cx="270" cy="34" r="16" />
          <path d="M246 42q26 4 48-16" />
          {t < burn && <path className="red" d={`M${x - 34} 98l-${16 + 8 * Math.sin(t * 60)} 8 ${16 + 8 * Math.sin(t * 60)} 8`} />}
          <path className="paper" d={`M${x - 34} 88h50q22 4 32 18-10 14-32 18h-50z`} />
          <path className="tint warm" d={`M${x - 34} 88l-10-14h24l12 14M${x - 34} 124l-10 14h24l12-14`} />
          <circle className="tint" cx={x + 10} cy="106" r="13" />
          <clipPath id="entrance-window">
            <circle cx={x + 10} cy="106" r="12" />
          </clipPath>
          <g clipPath="url(#entrance-window)">
            <Newton x={x + 8} y={131} size={0.9} />
          </g>
          <Arrow x={x - 10} y={62} dx={Math.min(t, burn) * 66} color="blue" label="v" />
        </>
      )
    },
  },
  // אותו כוח על שתי מסות: הכבדה מאיצה פחות
  'newton-4': {
    formula: 'ΣF = m · a',
    draw: (t) => {
      const cart = (y: number, a: number, load: number, label: string) => {
        const go = moved(0, a, t)
        const x = 70 + go
        return (
          <>
            <Floor y={y} />
            <Newton x={x - 32} y={y} size={1.2} step={go * 1.5} lean={12} />
            <path className="paper" d={`M${x} ${y - 10}v-${load}h52v${load}z`} />
            <Wheel x={x + 12} y={y} r={6} rolled={go} />
            <Wheel x={x + 40} y={y} r={6} rolled={go} />
            <Label x={x + 26} y={y - 10 - load / 2 + 6}>{label}</Label>
            <Arrow x={x + 54} y={y - 22} dx={34} />
          </>
        )
      }
      return (
        <>
          {cart(82, 36, 24, 'm')}
          {cart(176, 12, 44, '3m')}
        </>
      )
    },
  },
  // המעלית מאיצה למעלה, והמאזניים מראים יותר
  'newton-5': {
    formula: 'N = m · (g + a)',
    draw: (t) => {
      const start = 0.9
      const y = 176 - moved(0, 28, Math.max(0, t - start))
      const up = t > start
      return (
        <>
          <path d={`M110 6V196M210 6V196M160 0V${y - 104}`} />
          <path className="paper" d={`M118 ${y - 104}h84v104h-84z`} />
          <path className="tint" d={`M138 ${y - 9}h44v9h-44z`} />
          <Newton x={158} y={y - 9} size={1.6} hair={up ? 8 : 0} />
          <Label x={62} y={104}>{up ? '720 N' : '600 N'}</Label>
          <Arrow x={190} y={y - 40} dy={up ? -48 : -40} color="green" />
          <Arrow x={190} y={y - 40} dy={40} />
          {up && <Arrow x={240} y={130} dy={-46} color="blue" label="a" />}
        </>
      )
    },
  },
  // דוחפים זה את זה, ושניהם מתרחקים. הקל מהר יותר
  'newton-6': {
    formula: 'F₁ = −F₂',
    draw: (t) => {
      // אחרי שהידיים מתנתקות אין כוח, וכל אחד ממשיך במהירות קבועה
      const [start, end] = [0.3, 1.2]
      const push = Math.min(Math.max(0, t - start), end - start)
      const glide = Math.max(0, t - end)
      const go = (a: number) => moved(0, a, push) + a * push * glide
      const [slow, fast] = [go(24), go(48)]
      const board = (x: number, rolled: number) => (
        <>
          <path d={`M${x - 24} ${FLOOR - 14}l5 4h38l5-4`} />
          <Wheel x={x - 13} r={5} rolled={rolled} />
          <Wheel x={x + 13} r={5} rolled={rolled} />
        </>
      )
      const pushing = t > start && t < end
      const lean = pushing ? 10 : 0
      return (
        <>
          <Floor />
          {board(118 - slow, -slow)}
          <Newton x={118 - slow} y={FLOOR - 10} size={2.1} lean={lean} />
          {board(162 + fast, fast)}
          <Newton x={162 + fast} y={FLOOR - 10} size={1.5} left lean={lean} />
          {pushing && (
            <>
              <Arrow x={138} y={52} dx={-48} label="F₁" />
              <Arrow x={158} y={52} dx={48} color="blue" label="F₂" />
            </>
          )}
        </>
      )
    },
  },
  // תפוח תלוי מושך עגלה: אותו חבל, אותה תאוצה
  'newton-7': {
    formula: 'a = F / (m₁ + m₂)',
    draw: (t) => {
      const go = moved(0, 17, Math.max(0, t - 0.2))
      const x = 60 + go
      const y = 98 + go
      return (
        <>
          <path d="M10 92h226v92M30 92l-7 9M90 92l-7 9M150 92l-7 9M210 92l-7 9" />
          <path className="paper" d={`M${x} 82v-16h60v16z`} />
          <Wheel x={x + 14} y={92} r={6} rolled={go} />
          <Wheel x={x + 46} y={92} r={6} rolled={go} />
          <Newton x={x + 26} y={66} size={1.2} arm={-50} hair={-go / 6} />
          <path d={`M${x + 60} 70H252M264 82V${y}`} />
          <Wheel x={252} y={94} r={12} rolled={go} />
          <path d="M252 82L236 92" />
          <Apple x={264} y={y + 14} size={1.3} />
          <Arrow x={x + 64} y={56} dx={24} color="blue" label="T" />
          <Arrow x={288} y={y - 8} dy={34} label="F" />
        </>
      )
    },
  },
  // מחליקים בגרביים עד שהחיכוך עוצר
  'newton-8': {
    formula: 'f = μ · N',
    draw: (t) => {
      const stop = 2.4
      const s = Math.min(t, stop)
      const v = 170
      const x = 50 + moved(v, -v / stop, s)
      const speed = v * (1 - s / stop)
      return (
        <>
          <Floor />
          <path className="dashed" d={`M50 ${FLOOR + 7}H${x}`} />
          <Newton x={x} size={2} lean={-speed / 9} arm={-30 - speed / 5} hair={-speed / 9} />
          <Arrow x={x + 24} y={88} dx={speed * 0.32} color="blue" label="v" />
          {t < stop && <Arrow x={x - 14} y={FLOOR - 8} dx={-40} label="f" />}
        </>
      )
    },
  },
  // מזחלת במדרון: רק הרכיב שלאורך המדרון מאיץ
  'newton-9': {
    formula: 'a = g · sinθ',
    draw: (t) => {
      const angle = Math.atan2(120, 270)
      const go = moved(0, 48, t)
      const [x, y] = [56 + go * Math.cos(angle), 60 + go * Math.sin(angle)]
      const along = 60 * Math.sin(angle)
      return (
        <>
          <path d="M20 44L290 164H20z" />
          <path d="M246 164q-2-12 4-18" />
          <Label x={232} y={158}>θ</Label>
          <g transform={`translate(${x} ${y}) rotate(${(angle * 180) / Math.PI})`}>
            <path className="tint warm" d="M-26-8h52v5h-52z" />
            <path d="M-28 0h54q8 0 8-8" />
            <Newton x={0} y={-8} size={1.4} arm={-20} hair={-go / 9} />
          </g>
          <Arrow x={x} y={y - 24} dy={60} label="W" />
          <Arrow x={x + 24} y={y - 26} dx={along * Math.cos(angle)} dy={along * Math.sin(angle)} color="blue" />
        </>
      )
    },
  },
  // שני תפוחים על אותה דיסקה: אותה ω, ומי שרחוק פי שניים מהיר פי שניים
  'circle-1': {
    formula: 'v = ω · R',
    draw: (t) => {
      const angle = 2.2 * t
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
      return (
        <>
          <circle className="paper" cx={160} cy={102} r={76} />
          <circle className="dashed" cx={160} cy={102} r={38} />
          <circle className="ink" cx={160} cy={102} r={3} />
          <path d={`M160 102L${160 + 76 * cos} ${102 - 76 * sin}`} />
          {[38, 76].map((r) => (
            <g key={r}>
              <Apple x={160 + r * cos} y={102 - r * sin} />
              <Arrow x={160 + r * cos} y={102 - r * sin} dx={-0.6 * r * sin} dy={-0.6 * r * cos} color="blue" label="v" />
            </g>
          ))}
          <Newton x={40} y={190} size={1.1} arm={-30} />
        </>
      )
    },
  },
  // תפוח על חוט מסתובב, ואז החוט נקרע והוא ממשיך ישר, לפי המשיק
  'circle-2': {
    formula: 'aᵣ = v² / R',
    draw: (t) => {
      const [R, omega, snap] = [58, 3, 2]
      const angle = -Math.PI / 2 + omega * (Math.min(t, snap) - snap)
      const on = t < snap
      const x = 130 + R * Math.cos(angle) + (on ? 0 : R * omega * (t - snap))
      const y = 104 - R * Math.sin(angle)
      return (
        <>
          <circle className="dashed" cx={130} cy={104} r={R} />
          <Newton x={130} y={132} size={1} arm={-70} />
          {on ? <path d={`M130 104L${x} ${y}`} /> : <path d={`M130 104l${R * 0.5 * Math.cos(angle + 1)} ${-R * 0.5 * Math.sin(angle + 1)}`} />}
          <Apple x={x} y={y} />
          {on && <Arrow x={x} y={y} dx={-30 * Math.cos(angle)} dy={30 * Math.sin(angle)} label="aᵣ" />}
          {!on && <Arrow x={x} y={y} dx={40} color="blue" label="v" />}
        </>
      )
    },
  },
  // מטוטלת קונית: ככל שהתפוח מסתובב מהר יותר, החוט נפתח יותר
  'circle-3': {
    formula: 'tan θ = v² / (g · R)',
    draw: (t) => {
      const [length, theta] = [112, 0.15 + 0.6 * part(t, 0, 2.2)]
      const omega = Math.sqrt(400 / (length * Math.cos(theta)))
      const R = length * Math.sin(theta)
      const height = 24 + length * Math.cos(theta)
      const x = 160 + R * Math.cos(2 * omega * t)
      const y = height + 0.25 * R * Math.sin(2 * omega * t)
      return (
        <>
          <path d="M100 24h120M112 24l8-9M142 24l8-9M172 24l8-9M202 24l8-9" />
          <ellipse className="dashed" cx={160} cy={height} rx={R} ry={R / 4} />
          <path className="dashed" d={`M160 24V${height}`} />
          <path d={`M160 24L${x} ${y}`} />
          <Apple x={x} y={y} size={1.2} />
          <Label x={172} y={62}>θ</Label>
          <Newton x={52} y={188} size={1.2} arm={-40} />
        </>
      )
    },
  },
  // תפוח שמאיץ על מעגל: רכיב למרכז שגדל, ורכיב משיקי קבוע
  'circle-4': {
    formula: 'a = √(aᵣ² + aₜ²)',
    draw: (t) => {
      const [R, alpha, start] = [60, 0.9, 0.6]
      const omega = start + alpha * t
      const angle = -Math.PI / 2 + start * t + (alpha * t * t) / 2
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      const x = 150 + R * cos
      const y = 102 - R * sin
      const inward = 5 * omega * omega
      const along = 22
      return (
        <>
          <circle className="dashed" cx={150} cy={102} r={R} />
          <circle className="ink" cx={150} cy={102} r={3} />
          <Apple x={x} y={y} />
          <Arrow x={x} y={y} dx={-inward * cos} dy={inward * sin} color="blue" label="aᵣ" />
          <Arrow x={x} y={y} dx={-along * sin} dy={-along * cos} color="green" label="aₜ" />
          <Arrow x={x} y={y} dx={-inward * cos - along * sin} dy={inward * sin - along * cos} label="a" />
          <Newton x={272} y={188} size={1.1} left arm={-30} />
        </>
      )
    },
  },
  // תפוח בלולאה: בראש הוא כמעט לא נשען, ובתחתית הוא הכי מהיר
  'circle-5': {
    formula: 'v꜀ = √(g · R)',
    draw: (t) => {
      // הזווית נמדדת מראש הלולאה, והמהירות שם היא בדיוק הקריטית
      const [R, g, dt] = [62, 400, 0.005]
      let angle = -2.6
      for (let s = 0; s < t; s += dt) angle += (Math.sqrt(g * R + 2 * g * R * (1 - Math.cos(angle))) / R) * dt
      const x = 160 + (R - 9) * Math.sin(angle)
      const y = 98 - (R - 9) * Math.cos(angle)
      return (
        <>
          <Floor />
          <circle cx={160} cy={98} r={R} />
          <circle className="ink" cx={160} cy={98} r={3} />
          <path className="dashed" d="M160 98V36" />
          <Label x={172} y={76}>R</Label>
          <Apple x={x} y={y} />
          <Label x={160} y={24}>v꜀</Label>
          <Newton x={44} arm={-50} />
        </>
      )
    },
  },
}
