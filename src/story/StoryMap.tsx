import { useLayoutEffect, useRef } from 'react'
import { chapters, comingSoon } from '../../content/story'
import { bonuses } from '../../content/understanding/bonus'
import { extraOf } from '../understanding/logic'
import { useSession } from '../account/session'
import { Doodle, DOODLES, type DoodleName } from '../nerdy/Doodle'
import { Formula } from '../questions/Formula'
import { SHOWN } from '../shared/router'
import { Apples } from './Apples'
import { BANK, Clouds } from './Clouds'
import './map.css'
import type { Chapter, Mission } from './mission'
import { Happened } from './Happened'
import { Extra, extraFor, Lock } from './Stage'
import { applesNeeded, chapterApples, chapterGate, cloudedChapter, currentMission, frontier, isOpen, mainMissions, starsOf } from './story'
import { worldName, worldStages } from './world'

/** המרחקים במפה, בפיקסלים, מלמטה למעלה */
const STEP = 128
/** מקום בתחילת כל פרק לשמו, לציור ולמה שקרה */
const BANNER = 356
const TOP = 210

/** מה מצויר בצד הדרך: פעם הנוף של הפרק, פעם פיזיקה, פעם נוסחה */
const LANDS: Record<Chapter['land'], DoodleName[]> = {
  road: ['truck', 'train', 'house'],
  storm: ['trees', 'truck'],
  snow: ['mountain', 'trees'],
  village: ['house', 'mountain'],
  fair: ['pendulum', 'parabola'],
}
const FORMULAS = ['v = Δx / Δt', 'Δx = v · t', 'v = v₀ + a·t', 'v² = v₀² + 2a·Δx', 'ΣF = m·a', 'W = m·g', 'F₁₂ = −F₂₁', 'f = μ·N', 'E = m·c²']

/** איפה כל שלב עומד. x באחוזים מהרוחב, y בפיקסלים מלמטה. */
const layout = (() => {
  let y = 0
  let index = 0
  const bands = chapters.map((chapter) => {
    const from = y
    y += BANNER
    const stops = chapter.missions.filter((m) => !m.bonus).map((mission, place) => {
      const stop = { mission, index, place, land: chapter.land, x: 50 + 29 * Math.sin(index * 0.95), y }
      index++
      y += STEP
      return stop
    })
    return { chapter, from, to: y, stops }
  })
  return { bands, stops: bands.flatMap((b) => b.stops), height: y + TOP }
})()

/** איפה כל שלב בונוס: בצד הדרך, בין השלב שלו לשכן באותו פרק */
const sideStops = layout.bands.flatMap(({ stops }) =>
  bonuses.flatMap((bonus) => {
    const at = stops.findIndex((s) => s.mission.templateId === bonus.after)
    if (at < 0) return []
    const stop = stops[at]!
    const other = stops[at + 1] ?? stops[at - 1]!
    return [{ bonus, stop, other, x: (stop.x + other.x) / 2 > 50 ? 13 : 87, y: (stop.y + other.y) / 2 }]
  }),
)
/** הכניסה לתת־העולם של כל פרק: בצד הדרך, במקום שבו מתחילה שרשרת הבונוס הראשונה שלו */
const portals = layout.bands.flatMap(({ chapter, stops }, i) => {
  const inside = worldStages(chapter)
  if (inside.length === 0) return []
  const before = chapter.missions.slice(0, chapter.missions.indexOf(inside[0]!)).findLast((m) => !m.bonus)
  const taken = (at: number) => sideStops.some((s) => s.stop === stops[at])
  let at = Math.max(0, stops.findIndex((s) => s.mission === before))
  // שם כבר יש כוכב: יורדים מדרגה
  while (at > 0 && taken(at)) at--
  const stop = stops[at]!
  const other = stops[at + 1] ?? stops[at - 1]!
  return [{ number: i + 1, name: worldName(chapter), inside, stop, other, x: (stop.x + other.x) / 2 > 50 ? 19 : 81, y: (stop.y + other.y) / 2 }]
})
/** ליד שלב בונוס או כניסה לתת־עולם אין מקום לציור */
const crowded = new Set([...sideStops, ...portals].flatMap((s) => [s.stop.index, s.other.index]))

/** למה הפרק נעול, וכמה תפוחים חסרים */
function Gate({ progress, chapter }: { progress: Parameters<typeof chapterGate>[0]; chapter: Chapter }) {
  const short = chapterGate(progress, chapter)
  // כשעוד לא הגיעו לפרק הקודם אין מה להסביר
  if (!short || chapterApples(progress, short) === 0) return null
  return (
    <p className="gate">
      הפרק נפתח עם {applesNeeded(short)} תפוחים ב{short.title.split(':')[0]!}. יש לכם {chapterApples(progress, short)}.
    </p>
  )
}

const freeSide = (x: number) => (x > 50 ? 'left' : 'right')

/** קו חלק שעובר בין כל השלבים שברשימה */
export function road(stops: { x: number; y: number }[], height: number) {
  const at = (s: { x: number; y: number }) => ({ x: s.x, y: height - s.y })
  return stops
    .map((stop, i) => {
      const p = at(stop)
      if (i === 0) return `M${p.x} ${p.y}`
      const q = at(stops[i - 1]!)
      const middle = (p.y + q.y) / 2
      return `C${q.x} ${middle} ${p.x} ${middle} ${p.x} ${p.y}`
    })
    .join('')
}

/** מפת העולם: מתחילים למטה ומטפסים. מה שעברתם צבוע, ומה שלפניכם מחכה. */
export function StoryMap() {
  const { profile } = useSession()
  const { progress } = profile
  const current = currentMission(progress)
  const here = useRef<HTMLLIElement>(null)
  const ahead = frontier(progress)
  const reached = ahead ? mainMissions.indexOf(ahead) - Number(ahead !== current) : mainMissions.length - 1

  // מה שמעבר לפרק המעונן לא מצויר בכלל, והמפה נגמרת בענן
  const clouded = cloudedChapter(progress)
  const bands = clouded === null ? layout.bands : layout.bands.slice(0, clouded + 1)
  const stops = bands.flatMap((b) => b.stops)
  const fog = clouded === null ? null : bands[clouded]!
  const height = fog ? fog.to + BANK : layout.height

  useLayoutEffect(() => {
    // בסוף המפה אין שלב נוכחי, ונשארים למעלה
    const show = () => {
      // מי שרק מתחיל רואה את תחתית המפה, עם הציור של מה שקרה
      if (current === mainMissions[0]) window.scrollTo(0, document.documentElement.scrollHeight)
      else here.current?.scrollIntoView({ block: 'center' })
    }
    show()
    // הניווט גולל כל מסך חדש למעלה אחרי שהוא מוצג. חוזרים לשלב, אלא אם עוברים למסך אחר
    const back = () => {
      if (/^#\/story\/?$/.test(window.location.hash)) show()
    }
    window.addEventListener(SHOWN, back)
    return () => window.removeEventListener(SHOWN, back)
  }, [current])

  return (
    <div className="map" style={{ height }}>
      {bands.map(({ chapter, from, to }, i) => (
        <section key={chapter.title} className="land" data-land={chapter.land} style={{ bottom: from, height: (i === bands.length - 1 ? height : to) - from }}>
          <div className="chapter">
            <h2>{chapter.title}</h2>
            <Happened chapter={chapter} />
            <Gate progress={progress} chapter={chapter} />
          </div>
        </section>
      ))}
      <svg className="road" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={road(stops, height)} />
        {/* הדרך שעברתם, בכל פרק בצבע שלו. היא מתחילה בשלב האחרון של הפרק הקודם */}
        {bands.map(({ chapter, stops: own }) => {
          const walked = stops.filter((s) => s.index >= own[0]!.index - 1 && s.index <= own.at(-1)!.index && s.index <= reached)
          return <path key={chapter.title} className="walked" data-land={chapter.land} d={road(walked, height)} />
        })}
      </svg>
      {/* ליד השלב הנוכחי כתוב השם שלו, ואין מקום לציור */}
      {stops.map(({ index, x, y, mission }) => mission !== current && !crowded.has(index) && <Margin key={mission.templateId} index={index} x={x} y={y} />)}
      <ol>
        {stops.map(({ mission, index, place, land, x, y }) => (
          <li key={mission.templateId} data-land={land} ref={mission === current ? here : undefined} style={{ left: `${x}%`, bottom: y }}>
            <Stop mission={mission} extra={extraFor(land, place)} place={place} side={freeSide(x)} number={index + 1} stars={starsOf(progress, mission)} current={mission === current} open={isOpen(progress, mission)} />
          </li>
        ))}
        {sideStops
          .filter(({ stop }) => stops.includes(stop))
          .map(({ bonus, stop, x, y }) => {
            const stars = extraOf(progress).stages?.[bonus.id] ?? 0
            const open = starsOf(progress, stop.mission) > 0
            const inside = (
              <>
                <span aria-hidden="true">★</span>
                <span className="sr">
                  שלב בונוס: {bonus.title}
                  {!open && ', עוד נעול'}
                </span>
                {stars > 0 && <Apples count={stars} />}
              </>
            )
            return (
              <li key={bonus.id} data-land={stop.land} style={{ left: `${x}%`, bottom: y }}>
                {open ? (
                  <a className="node bonus" data-state="open" href={`#/bonus/${bonus.id}`}>
                    {inside}
                  </a>
                ) : (
                  <span className="node bonus" data-state="locked">
                    {inside}
                  </span>
                )}
                <small className="bonus-name" aria-hidden="true">
                  בונוס
                </small>
              </li>
            )
          })}
        {portals
          .filter(({ stop }) => stops.includes(stop))
          .map(({ number, name, inside, stop, x, y }) => {
            const open = inside.some((m) => isOpen(progress, m))
            const done = inside.filter((m) => starsOf(progress, m) > 0).length
            const content = (
              <>
                <Portal />
                <span className="sr">
                  {name} של פרק {number}, עברתם {done} מתוך {inside.length} שלבים
                  {!open && ', עוד נעול'}
                </span>
              </>
            )
            return (
              <li key={`world-${number}`} data-land={stop.land} style={{ left: `${x}%`, bottom: y }}>
                {open ? (
                  <a className="portal" href={`#/story/world/${number}`}>
                    {content}
                  </a>
                ) : (
                  <span className="portal" data-state="locked">
                    {content}
                  </span>
                )}
                <small className="bonus-name" aria-hidden="true">
                  {name} <bdi>{done}/{inside.length}</bdi>
                </small>
              </li>
            )
          })}
      </ol>
      {fog ? (
        <Clouds from={fog.from + BANNER} to={fog.to} />
      ) : (
        <p className="map-soon">
          {current ? 'ההמשך עוד מצויר' : 'הכפר ניצל! ההמשך עוד מצויר'}: {comingSoon.join(', ')}.
        </p>
      )}
    </div>
  )
}

/** השער: מערבולת עם כוכב באמצע */
function Portal() {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <circle className="rim" r="44" />
      <g className="swirl">
        <path d="M0-34a34 34 0 0 1 34 34M0 34a34 34 0 0 1-34-34M24 0a24 24 0 0 1-24 24M-24 0a24 24 0 0 1 24-24" />
      </g>
      <path className="star" d="M0-17l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" />
    </svg>
  )
}

interface StopProps {
  mission: Mission
  number: number
  /** המקום בתוך הפרק */
  place: number
  extra: ReturnType<typeof extraFor>
  /** הצד הפנוי, שבו כתוב שם השלב הנוכחי */
  side: 'left' | 'right'
  stars: number
  current: boolean
  open: boolean
}

export function Stop({ mission, number, place, extra, side, stars, current, open }: StopProps) {
  const label = (
    <>
      <span className="sr">שלב </span>
      <span className="number">{number}</span>
      <span className="sr">
        : {mission.title}
        {!open && ', עוד נעול'}
      </span>
    </>
  )
  if (!open) {
    return (
      <span className="node" data-state="locked">
        <Lock place={place} />
        {label}
      </span>
    )
  }
  return (
    <>
      {current && <span className="map-here" data-side={side}>{mission.title}</span>}
      <a className="node" data-state={current ? 'current' : 'done'} href={`#/story/${mission.templateId}`}>
        {extra && <Extra name={extra} />}
        {label}
        {/* שלב פתוח שעוד לא עברו, למשל כזה שנוסף מאחור, מראה תבניות ריקות */}
        {(stars > 0 || !current) && <Apples count={stars} />}
      </a>
    </>
  )
}

/** הציור שבשוליים, בצד הפנוי של הדרך. */
function Margin({ index, x, y }: { index: number; x: number; y: number }) {
  // כשהשלב באמצע אין מקום משני הצדדים
  if (Math.abs(x - 50) < 9) return null
  const { land } = layout.bands.find((b) => b.stops.some((s) => s.index === index))!.chapter
  const views = LANDS[land]
  return (
    <span className="map-margin" aria-hidden="true" style={{ [freeSide(x)]: '5%', bottom: y - 18 }}>
      {index % 3 === 0 && <Doodle name={views[(index / 3) % views.length]!} />}
      {index % 3 === 1 && <Doodle name={DOODLES[((index - 1) / 3) % DOODLES.length]!} />}
      {index % 3 === 2 && <b><Formula math={FORMULAS[((index - 2) / 3) % FORMULAS.length]!} /></b>}
    </span>
  )
}
