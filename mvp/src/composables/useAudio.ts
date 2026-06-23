// VIS-0/VIS-2: процедурный звук через WebAudio — без файлов, полностью self-contained.
// sfx на события ленты + АТМОСФЕРНЫЙ ЭМБИЕНТ ПОД ЛОКАЦИЮ (морг/маяк/участок) с кросс-фейдом.
// Реальные сэмплы (Howler + дождь/джаз/озвучка) подключим позже на этот же интерфейс.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false
let noiseBuf: AudioBuffer | null = null

function ac(): AudioContext {
  if (!ctx) {
    const Ctor = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.9
    master.connect(ctx.destination)
  }
  return ctx
}

function noise(): AudioBuffer {
  const c = ac()
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noiseBuf
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.2, slideTo?: number, dest?: AudioNode) {
  try {
    const c = ac(), t = c.currentTime
    const o = c.createOscillator(), g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(dest ?? master!)
    o.start(t)
    o.stop(t + dur + 0.03)
  } catch { /* */ }
}

function burst(dur: number, freq: number, gain = 0.3, q = 1, type: BiquadFilterType = 'bandpass') {
  try {
    const c = ac(), t = c.currentTime
    const src = c.createBufferSource(); src.buffer = noise()
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
    const g = c.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(master!)
    src.start(t); src.stop(t + dur + 0.02)
  } catch { /* */ }
}

function chord(freqs: number[], dur: number, gain = 0.08, type: OscillatorType = 'sine') {
  freqs.forEach((f) => tone(f, dur, type, gain))
}

// ── палитра sfx (события ленты) ──────────────────────────────────────────────
const sfx = {
  click: () => tone(880, 0.04, 'square', 0.06),
  dice: () => {
    for (let i = 0; i < 6; i++) setTimeout(() => burst(0.05, 1200 + Math.random() * 1500, 0.18, 2), i * 80)
    setTimeout(() => { burst(0.1, 300, 0.35, 1, 'lowpass'); tone(180, 0.12, 'sine', 0.12) }, 560)
  },
  clue: () => { tone(1320, 0.45, 'sine', 0.12); tone(1980, 0.45, 'sine', 0.06) },
  reveal: () => tone(420, 0.5, 'sine', 0.14, 760),
  stamp: () => { burst(0.12, 220, 0.5, 1, 'lowpass'); tone(120, 0.16, 'triangle', 0.18) },
  page: () => burst(0.22, 3200, 0.13, 0.7, 'highpass'),
  step: () => burst(0.14, 160, 0.22, 0.8, 'lowpass'),
  stinger: () => { tone(70, 1.3, 'sawtooth', 0.16); tone(104, 1.3, 'sawtooth', 0.1) },
  // музыкальные биты (VIS-3)
  lockIn: () => { tone(659, 0.12, 'triangle', 0.12); setTimeout(() => tone(988, 0.34, 'triangle', 0.12), 95) },
  win: () => {
    chord([196, 294, 392], 1.8, 0.06)            // тёплый аккорд-подложка
    setTimeout(() => tone(392, 0.5, 'triangle', 0.1, 587), 220)
    setTimeout(() => chord([262, 330, 392, 523], 2.4, 0.05), 950) // разрешение
  },
  wrong: () => { tone(150, 0.6, 'sawtooth', 0.13, 112); tone(159, 0.6, 'sawtooth', 0.07) },
}

const EVENT_SFX: Record<string, () => void> = {
  roll: sfx.dice, clue: sfx.clue, conclusion: sfx.reveal, combo: sfx.lockIn,
  handoff: sfx.lockIn, puzzle: sfx.clue, improv: sfx.click, accuse: sfx.stinger,
  enter: sfx.step, phase: sfx.reveal,
}
function play(eventType: string) { EVENT_SFX[eventType]?.() }

// ── атмосферный эмбиент под локацию ──────────────────────────────────────────
interface Bed { gain: GainNode; stop: () => void }
let bed: Bed | null = null
let started = false
let wantedLoc = 'morgue'

// слой дождя (шум через полосовой фильтр + лёгкий LFO), подключённый к узлу bed
function rainLayer(dest: GainNode, hp: number, lp: number, gain: number): () => void {
  const c = ac()
  const src = c.createBufferSource(); src.buffer = noise(); src.loop = true
  const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp
  const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp
  const g = c.createGain(); g.gain.value = gain
  src.connect(h).connect(l).connect(g).connect(dest)
  const lfo = c.createOscillator(), lg = c.createGain()
  lfo.frequency.value = 0.18; lg.gain.value = Math.min(900, lp * 0.2)
  lfo.connect(lg).connect(l.frequency); lfo.start(); src.start()
  return () => { try { src.stop(); lfo.stop() } catch { /* */ } }
}

// низкий гул-дрон
function droneLayer(dest: GainNode, freq: number, gain: number): () => void {
  const c = ac()
  const o = c.createOscillator(), g = c.createGain()
  o.type = 'sine'; o.frequency.value = freq; g.gain.value = gain
  o.connect(g).connect(dest); o.start()
  return () => { try { o.stop() } catch { /* */ } }
}

function every(ms: number, fn: () => void): () => void {
  const id = setInterval(fn, ms)
  return () => clearInterval(id)
}

// разовые атмосферные звуки
const foghorn = () => { tone(92, 2.2, 'sawtooth', 0.10); tone(138, 2.2, 'sine', 0.05) } // «последний гудок»
const drip = () => tone(1400 + Math.random() * 400, 0.12, 'sine', 0.05)
const clockTick = () => burst(0.03, 2200, 0.05, 3)

function buildBed(loc: string): Bed {
  const c = ac()
  const g = c.createGain(); g.gain.value = 0.0001; g.connect(master!)
  const cleanups: Array<() => void> = []
  if (loc === 'scene') {
    // маяк: тяжёлый ливень + периодический гудок
    cleanups.push(rainLayer(g, 300, 7000, 0.085))
    cleanups.push(every(12000, foghorn))
    setTimeout(foghorn, 1500)
  } else if (loc === 'morgue') {
    // морг: приглушённый дождь за стеной + холодный гул + капель
    cleanups.push(rainLayer(g, 600, 2400, 0.022))
    cleanups.push(droneLayer(g, 52, 0.05))
    cleanups.push(every(5200, drip))
  } else if (loc === 'precinct') {
    // участок: ровный дождь + тиканье часов
    cleanups.push(rainLayer(g, 420, 2600, 0.04))
    cleanups.push(every(1000, clockTick))
  } else {
    cleanups.push(rainLayer(g, 420, 5500, 0.05))
  }
  return { gain: g, stop: () => cleanups.forEach((fn) => fn()) }
}

function applyBed(loc: string) {
  try {
    const c = ac(), now = c.currentTime
    const nb = buildBed(loc)
    nb.gain.gain.exponentialRampToValueAtTime(1, now + 1.6) // фейд-ин
    const old = bed
    bed = nb
    if (old) {
      old.gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2) // фейд-аут
      setTimeout(() => old.stop(), 1300)
    }
  } catch { /* */ }
}

// меняем локацию (вызывается из watcher); до старта аудио — только запоминаем
function setLocation(loc: string) {
  wantedLoc = loc
  if (started) applyBed(loc)
}

async function ensureStarted() {
  if (started) return
  try {
    const c = ac()
    if (c.state === 'suspended') await c.resume()
    started = true
    applyBed(wantedLoc)
  } catch { /* */ }
}

function setMuted(v: boolean) {
  muted = v
  if (master) master.gain.value = v ? 0 : 0.9
}
function isMuted() { return muted }

export function useAudio() {
  return { ensureStarted, setLocation, play, sfx, setMuted, isMuted }
}
