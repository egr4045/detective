// VIS-0: процедурный звук через WebAudio — без файлов, полностью self-contained.
// Реальные сэмплы (Howler + дождь/джаз/озвучка) подключим в VIS-2/VIS-3,
// сохранив этот же интерфейс play()/ambient.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false
let noiseBuf: AudioBuffer | null = null
let ambient: { stop: () => void } | null = null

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

function tone(freq: number, dur: number, type: OscillatorType = 'sine', gain = 0.2, slideTo?: number) {
  try {
    const c = ac(), t = c.currentTime
    const o = c.createOscillator(), g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(master!)
    o.start(t)
    o.stop(t + dur + 0.03)
  } catch { /* no audio ctx yet */ }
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

// ── палитра sfx ──────────────────────────────────────────────────────────────
const sfx = {
  click: () => tone(880, 0.04, 'square', 0.06),
  dice: () => {
    // клаттер кубика: несколько коротких щелчков + финальный «стук»
    for (let i = 0; i < 6; i++) setTimeout(() => burst(0.05, 1200 + Math.random() * 1500, 0.18, 2), i * 80)
    setTimeout(() => { burst(0.1, 300, 0.35, 1, 'lowpass'); tone(180, 0.12, 'sine', 0.12) }, 560)
  },
  clue: () => { tone(1320, 0.45, 'sine', 0.12); tone(1980, 0.45, 'sine', 0.06) },
  reveal: () => tone(420, 0.5, 'sine', 0.14, 760),
  stamp: () => { burst(0.12, 220, 0.5, 1, 'lowpass'); tone(120, 0.16, 'triangle', 0.18) },
  page: () => burst(0.22, 3200, 0.13, 0.7, 'highpass'),
  step: () => burst(0.14, 160, 0.22, 0.8, 'lowpass'),
  stinger: () => { tone(70, 1.3, 'sawtooth', 0.16); tone(104, 1.3, 'sawtooth', 0.1) },
}

// событие из ленты движка → звук
const EVENT_SFX: Record<string, () => void> = {
  roll: sfx.dice,
  clue: sfx.clue,
  conclusion: sfx.reveal,
  combo: sfx.stamp,
  handoff: sfx.stamp,
  puzzle: sfx.clue,
  improv: sfx.click,
  accuse: sfx.stinger,
  enter: sfx.step,
  phase: sfx.reveal,
}

function play(eventType: string) {
  EVENT_SFX[eventType]?.()
}

async function ensureStarted() {
  try {
    const c = ac()
    if (c.state === 'suspended') await c.resume()
  } catch { /* */ }
}

function startAmbient() {
  if (ambient) return
  try {
    const c = ac(), t = c.currentTime
    const src = c.createBufferSource(); src.buffer = noise(); src.loop = true
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5500
    const g = c.createGain(); g.gain.value = 0.0001
    src.connect(hp).connect(lp).connect(g).connect(master!)
    // лёгкий «дрейф» дождя
    const lfo = c.createOscillator(), lg = c.createGain()
    lfo.frequency.value = 0.18; lg.gain.value = 900
    lfo.connect(lg).connect(lp.frequency)
    lfo.start(); src.start()
    g.gain.exponentialRampToValueAtTime(0.05, t + 2.5)
    ambient = {
      stop: () => {
        const now = c.currentTime
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1)
        setTimeout(() => { try { src.stop(); lfo.stop() } catch { /* */ } }, 1100)
        ambient = null
      },
    }
  } catch { /* */ }
}

function stopAmbient() { ambient?.stop() }

function setMuted(v: boolean) {
  muted = v
  if (master) master.gain.value = v ? 0 : 0.9
}
function isMuted() { return muted }

export function useAudio() {
  return { ensureStarted, startAmbient, stopAmbient, play, sfx, setMuted, isMuted }
}
