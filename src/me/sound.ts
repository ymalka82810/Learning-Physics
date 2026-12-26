/*
 * המוזיקה של פתיחת מתנה ושל הצמיחה במטע. מנוגנת בדפדפן עצמו (WebAudio), בלי קבצים להורדה ובלי זכויות של אחרים.
 * הדפדפן מרשה צליל רק אחרי נגיעה, ולכן wakeSound נקרא מתוך הלחיצה על המתנה.
 */
const KEY = 'gift-sound'
let audio: AudioContext | null = null

export const soundOn = () => localStorage.getItem(KEY) !== 'off'
export function setSound(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off')
  if (!on) stopSound()
}

export function wakeSound() {
  if (!soundOn() || typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  if (audio.state !== 'running') void audio.resume().catch(() => {})
}

export function stopSound() {
  void audio?.close().catch(() => {})
  audio = null
}

/** צליל אחד: עולה מהר, ודועך עד הסוף. to הוא גובה שאליו הוא מחליק */
function note(out: AudioNode, at: number, pitch: number, length: number, volume: number, type: OscillatorType = 'triangle', to?: number) {
  const c = audio!
  const tone = c.createOscillator()
  const gain = c.createGain()
  tone.type = type
  tone.frequency.setValueAtTime(pitch, at)
  if (to) tone.frequency.exponentialRampToValueAtTime(to, at + length)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  tone.connect(gain).connect(out)
  tone.start(at)
  tone.stop(at + length + 0.05)
}

/** רעש מסונן: תוף ומצילה */
function noise(out: AudioNode, at: number, length: number, volume: number, from: number, to: number, swell = false) {
  const c = audio!
  const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const source = c.createBufferSource()
  source.buffer = buffer
  const filter = c.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + length)
  const gain = c.createGain()
  gain.gain.setValueAtTime(swell ? 0.0001 : volume, at)
  gain.gain.exponentialRampToValueAtTime(swell ? volume : 0.0001, at + length)
  source.connect(filter).connect(gain).connect(out)
  source.start(at)
}

function mix() {
  if (!soundOn() || !audio) return null
  const out = audio.createDynamicsCompressor()
  out.connect(audio.destination)
  return { out, now: audio.currentTime + 0.03 }
}

/** המתח שלפני הפתיחה: תוף שמתגבר וצליל שעולה */
export function playBuildUp(seconds: number) {
  const m = mix()
  if (!m) return
  const { out, now } = m
  for (let t = 0, gap = 0.16; t < seconds - 0.05; t += gap, gap = Math.max(0.045, gap * 0.86)) noise(out, now + t, 0.09, 0.12 + (0.35 * t) / seconds, 180, 120)
  noise(out, now, seconds, 0.22, 300, 5000, true)
  note(out, now, 130, seconds, 0.09, 'sawtooth', 520)
}

/** שדרוג: נקישות וצליל שעולה בזמן שהצבע משתלט, ובסוף צלצול מתכת */
export function playUpgrade(seconds: number) {
  const m = mix()
  if (!m) return
  const { out, now } = m
  for (let t = 0, gap = 0.14; t < seconds - 0.05; t += gap, gap = Math.max(0.05, gap * 0.9)) {
    noise(out, now + t, 0.05, 0.1 + (0.2 * t) / seconds, 2500, 1800)
    note(out, now + t, 220 * 2 ** (t / seconds) * 1.5, 0.08, 0.08, 'square')
  }
  note(out, now, 180, seconds, 0.1, 'sawtooth', 720)
  noise(out, now, seconds, 0.15, 500, 6000, true)
  const hit = now + seconds
  noise(out, hit, 0.12, 0.45, 4000, 3000)
  note(out, hit, 110, 0.4, 0.4, 'sine', 55)
  // צלילים שאינם כפולות זה של זה נשמעים כמו מתכת
  for (const [ratio, volume] of [[1, 0.28], [2.76, 0.14], [5.4, 0.08], [8.93, 0.04]] as const) note(out, hit, 523.25 * ratio, 1.8, volume, 'sine')
  for (const [i, pitch] of [783.99, 1046.5, 1318.5, 1568].entries()) note(out, hit + 0.12 + i * 0.09, pitch, 0.5, 0.12)
}

/** הפתיחה: מכה, תרועה של ארבעה צלילים, אקורד ארוך ונצנוצים */
export function playFanfare() {
  const m = mix()
  if (!m) return
  const { out, now } = m
  note(out, now, 110, 0.6, 0.5, 'sine', 45)
  noise(out, now, 1.8, 0.3, 6500, 3500)
  const C = [523.25, 659.25, 783.99, 1046.5]
  C.forEach((pitch, i) => {
    note(out, now + i * 0.13, pitch, 0.3, 0.2)
    note(out, now + i * 0.13, pitch / 2, 0.3, 0.07, 'sawtooth')
  })
  for (const pitch of [261.63, 523.25, 659.25, 783.99, 1046.5]) {
    note(out, now + 0.6, pitch, 2.2, 0.11)
    note(out, now + 0.6, pitch * 1.004, 2.2, 0.05, 'sawtooth')
  }
  for (let i = 0; i < 14; i++) note(out, now + 0.7 + i * 0.11, 1568 * 2 ** (((i * 5) % 12) / 12), 0.35, 0.05, 'sine')
}

/** צליל רך: נכנס לאט ונמוג לאט, בלי מכה */
function soft(out: AudioNode, at: number, pitch: number, length: number, volume: number, attack: number) {
  const c = audio!
  const tone = c.createOscillator()
  const gain = c.createGain()
  tone.type = 'sine'
  tone.frequency.setValueAtTime(pitch, at)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.linearRampToValueAtTime(volume, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  tone.connect(gain).connect(out)
  tone.start(at)
  tone.stop(at + length + 0.05)
}

/**
 * צמיחה במטע: רגוע ושקט, לא כמו פתיחת מתנה. אקורד חם ברקע, ופעמון עדין לכל תוספת שצומחת (אחת ב־gap שניות),
 * בסולם עולה. בסוף האקורד נמוג.
 */
export function playGrowth(count: number, gap: number) {
  const m = mix()
  if (!m) return
  const { out, now } = m
  const length = count * gap + 3
  // דו, סול ומי: מרווחים רחבים, שנשמעים פתוחים ושלווים
  for (const [pitch, volume] of [[130.81, 0.07], [196, 0.05], [329.63, 0.03]] as const) {
    soft(out, now, pitch, length, volume, 1.2)
    soft(out, now, pitch * 1.003, length, volume / 2, 1.6)
  }
  // הסולם הפנטטוני: כל צירוף של צלילים ממנו נשמע נעים
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]
  for (let i = 0; i < count; i++) {
    const at = now + 0.4 + i * gap
    const pitch = scale[i % scale.length]!
    soft(out, at, pitch, 2.2, 0.11, 0.06)
    soft(out, at, pitch * 2, 1.4, 0.02, 0.06)
    soft(out, at + gap / 2, scale[(i + 2) % scale.length]!, 1.8, 0.05, 0.08)
  }
}
