import { useLayoutEffect, useRef } from 'react'
import { chapters, comingSoon } from '../../content/story'
import { useSession } from '../account/session'
import { Doodle, DOODLES, type DoodleName } from '../nerdy/Doodle'
import { written } from '../shared/notation'
import { SHOWN } from '../shared/router'
import './map.css'
import type { Chapter, Mission } from './mission'
import { Happened } from './Happened'
import { Stars } from './Stars'
import { currentMission, isOpen, missions, starsOf } from './story'

/** המרחקים במפה, בפיקסלים, מלמטה למעלה */
const STEP = 112
/** מקום בתחילת כל פרק לשמו, לציור ולמה שקרה */
const BANNER = 330
const TOP = 210

/** מה מצויר בצד הדרך: פעם הנוף של הפרק, פעם פיזיקה, פעם נוסחה */
const LANDS: Record<Chapter['land'], DoodleName[]> = {
  road: ['truck', 'train', 'house'],
  storm: ['trees', 'truck'],
  snow: ['mountain', 'trees'],
  village: ['house', 'mountain'],
}
const FORMULAS = ['v = Δx / Δt', 'Δx = v · t', 'v = v₀ + a·t', 'v² = v₀² + 2a·Δx', 'ΣF = m·a', 'W = m·g', 'F₁₂ = −F₂₁', 'f = μ·N', 'E = m·c²']

/** איפה כל שלב עומד. x באחוזים מהרוחב, y בפיקסלים מלמטה. */
const layout = (() => {
  let y = 0
  let index = 0
  const bands = chapters.map((chapter) => {
    const from = y
    y += BANNER
    const stops = chapter.missions.map((mission) => {
      const stop = { mission, index, x: 50 + 29 * Math.sin(index * 0.95), y }
      index++
      y += STEP
      return stop
    })
    return { chapter, from, to: y, stops }
  })
  return { bands, stops: bands.flatMap((b) => b.stops), height: y + TOP }
})()

/** קו חלק שעובר בין כל השלבים שברשימה */
function road(stops: { x: number; y: number }[]) {
  const at = (s: { x: number; y: number }) => ({ x: s.x, y: layout.height - s.y })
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
  const reached = current ? missions.indexOf(current) : missions.length - 1

  useLayoutEffect(() => {
    // בסוף המפה אין שלב נוכחי, ונשארים למעלה
    const show = () => {
      // מי שרק מתחיל רואה את תחתית המפה, עם הציור של מה שקרה
      if (current === missions[0]) window.scrollTo(0, document.documentElement.scrollHeight)
      else here.current?.scrollIntoView({ block: 'center' })
    }
    show()
    // אחרי הצטרפות בקישור הכתובת מתחלפת כשהמפה כבר מוצגת, והדף קופץ למעלה. חוזרים לשלב, אלא אם עוברים למסך אחר
    const back = () => {
      if (/^#?\/?$/.test(window.location.hash)) show()
    }
    window.addEventListener(SHOWN, back)
    return () => window.removeEventListener(SHOWN, back)
  }, [current])

  return (
    <div className="map" style={{ height: layout.height }}>
      {layout.bands.map(({ chapter, from, to }, i) => (
        <section key={chapter.title} className="land" data-land={chapter.land} style={{ bottom: from, height: (i === layout.bands.length - 1 ? layout.height : to) - from }}>
          <div className="chapter">
            <h2>{chapter.title}</h2>
            <Happened chapter={chapter} />
          </div>
        </section>
      ))}
      <svg className="road" viewBox={`0 0 100 ${layout.height}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={road(layout.stops)} />
        <path className="walked" d={road(layout.stops.slice(0, reached + 1))} />
      </svg>
      {layout.stops.map(({ index, x, y, mission }) => (
        <Margin key={mission.templateId} index={index} x={x} y={y} />
      ))}
      <ol>
        {layout.stops.map(({ mission, index, x, y }) => (
          <li key={mission.templateId} ref={mission === current ? here : undefined} style={{ left: `${x}%`, bottom: y }}>
            <Stop mission={mission} number={index + 1} stars={starsOf(progress, mission)} current={mission === current} open={isOpen(progress, mission)} />
          </li>
        ))}
      </ol>
      <p className="map-soon">
        {current ? 'ההמשך עוד מצויר' : 'הכפר ניצל! ההמשך עוד מצויר'}: {comingSoon.join(', ')}.
      </p>
    </div>
  )
}

function Stop({ mission, number, stars, current, open }: { mission: Mission; number: number; stars: number; current: boolean; open: boolean }) {
  const state = current ? 'current' : stars > 0 ? 'done' : 'locked'
  const inside = (
    <>
      <span className="sr">שלב </span>
      {number}
      <span className="sr">
        : {mission.title}
        {!open && ', עוד נעול'}
      </span>
    </>
  )
  return (
    <>
      {current && <span className="map-here">{mission.title}</span>}
      {open ? (
        <a className="node" data-state={state} href={`#/story/${mission.templateId}`}>
          {inside}
        </a>
      ) : (
        <span className="node" data-state={state}>
          {inside}
        </span>
      )}
      {stars > 0 && <Stars count={stars} />}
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
    <span className="map-margin" aria-hidden="true" style={{ [x > 50 ? 'left' : 'right']: '5%', bottom: y - 18 }}>
      {index % 3 === 0 && <Doodle name={views[(index / 3) % views.length]!} />}
      {index % 3 === 1 && <Doodle name={DOODLES[((index - 1) / 3) % DOODLES.length]!} />}
      {index % 3 === 2 && <b dir="ltr">{written(FORMULAS[((index - 2) / 3) % FORMULAS.length]!)}</b>}
    </span>
  )
}
