import { useEffect, useRef } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'

/**
 * Dear Year's soundtrack is composed live on the device with the Web Audio API.
 * Nothing is sampled or downloaded: every note of the felt piano, the music box and the
 * string pad is synthesised from oscillators. The music is original (no copyright), adds
 * 0 bytes to the app, and never plays exactly the same way twice.
 *
 * Screens ask for a *scene* (writing, unsealing, a season of the year book). Scenes form a
 * stack like the back button: the topmost one plays, and changes crossfade.
 */

export type Season = 'winter' | 'spring' | 'summer' | 'autumn' | 'night'
export type Scene = 'write' | 'unseal' | Season
export type Sfx = 'fold' | 'flap' | 'seal' | 'crack' | 'bloom' | 'page'

const VOLUME = 0.8

/* ───────────── little helpers ───────────── */

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
const rand = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]

export function seasonForMonth(month0: number): Season {
  if (month0 === 11 || month0 <= 1) return 'winter'
  if (month0 <= 4) return 'spring'
  if (month0 <= 7) return 'summer'
  return 'autumn'
}

/* ───────────── the score ───────────── */

interface Chord {
  bass: number
  pad: number[]
}
interface Part {
  density: number
  level: number
  lo: number
  hi: number
}
interface SceneDef {
  bpm: number
  barsPerChord: number
  chords: Chord[]
  /** pitch classes melodies walk over */
  scale: number[]
  pad: number
  padCutoff: number
  bass: number
  piano?: Part
  box?: Part
  arp?: { density: number; level: number }
}

const SCENES: Record<Scene, SceneDef> = {
  // the writing room: slow felt piano over a warm pad, D major
  write: {
    bpm: 64,
    barsPerChord: 2,
    chords: [
      { bass: 38, pad: [57, 61, 64, 66] }, // Dmaj9
      { bass: 47, pad: [54, 57, 61, 62] }, // Bm9
      { bass: 43, pad: [54, 57, 59, 62] }, // Gmaj9
      { bass: 45, pad: [52, 57, 59, 64] }, // A6sus2
    ],
    scale: [2, 4, 6, 9, 11],
    pad: 0.9,
    padCutoff: 720,
    bass: 0.5,
    piano: { density: 0.4, level: 1, lo: 62, hi: 81 },
    box: { density: 0.04, level: 0.6, lo: 81, hi: 93 },
  },
  // the year book's opening and closing: Eb major, music box over piano
  night: {
    bpm: 60,
    barsPerChord: 2,
    chords: [
      { bass: 39, pad: [55, 58, 62, 65] }, // Ebmaj9
      { bass: 48, pad: [55, 58, 62, 63] }, // Cm9
      { bass: 44, pad: [55, 60, 62, 63] }, // Abmaj7#11
      { bass: 46, pad: [53, 58, 60, 65] }, // Bbsus
    ],
    scale: [3, 5, 7, 10, 0],
    pad: 1,
    padCutoff: 680,
    bass: 0.45,
    piano: { density: 0.28, level: 0.9, lo: 63, hi: 82 },
    box: { density: 0.2, level: 0.8, lo: 79, hi: 94 },
  },
  // Dec–Feb: crystalline music box, C lydian, very slow
  winter: {
    bpm: 56,
    barsPerChord: 2,
    chords: [
      { bass: 36, pad: [55, 59, 62, 64] }, // Cmaj9
      { bass: 45, pad: [55, 59, 60, 64] }, // Am9
      { bass: 41, pad: [57, 59, 64, 65] }, // Fmaj7#11
      { bass: 43, pad: [55, 57, 62, 64] }, // G6/9
    ],
    scale: [0, 2, 4, 7, 9],
    pad: 1.1,
    padCutoff: 640,
    bass: 0.35,
    piano: { density: 0.1, level: 0.75, lo: 60, hi: 72 },
    box: { density: 0.36, level: 1, lo: 72, hi: 91 },
  },
  // Mar–May: hopeful G major with rolling arpeggios
  spring: {
    bpm: 72,
    barsPerChord: 2,
    chords: [
      { bass: 43, pad: [57, 59, 62, 66] }, // Gmaj9
      { bass: 40, pad: [54, 55, 59, 62] }, // Em9
      { bass: 48, pad: [55, 59, 62, 64] }, // Cmaj9
      { bass: 50, pad: [55, 57, 62, 64] }, // D6sus
    ],
    scale: [7, 9, 11, 2, 4],
    pad: 0.75,
    padCutoff: 800,
    bass: 0.45,
    piano: { density: 0.3, level: 0.9, lo: 67, hi: 86 },
    box: { density: 0.06, level: 0.6, lo: 79, hi: 91 },
    arp: { density: 0.65, level: 0.55 },
  },
  // Jun–Aug: warm, fuller F major
  summer: {
    bpm: 70,
    barsPerChord: 2,
    chords: [
      { bass: 41, pad: [57, 60, 64, 67] }, // Fmaj9
      { bass: 38, pad: [57, 60, 64, 65] }, // Dm9
      { bass: 46, pad: [57, 60, 62, 65] }, // Bbmaj9
      { bass: 48, pad: [55, 60, 62, 65] }, // C6sus
    ],
    scale: [5, 7, 9, 0, 2],
    pad: 1,
    padCutoff: 820,
    bass: 0.5,
    piano: { density: 0.42, level: 1, lo: 65, hi: 84 },
    box: { density: 0.05, level: 0.5, lo: 77, hi: 89 },
    arp: { density: 0.4, level: 0.45 },
  },
  // Sep–Nov: wistful A minor
  autumn: {
    bpm: 62,
    barsPerChord: 2,
    chords: [
      { bass: 45, pad: [55, 59, 60, 64] }, // Am9
      { bass: 41, pad: [57, 60, 64, 67] }, // Fmaj9
      { bass: 48, pad: [55, 59, 62, 64] }, // Cmaj9
      { bass: 43, pad: [52, 55, 59, 62] }, // G6
    ],
    scale: [9, 0, 2, 4, 7],
    pad: 0.95,
    padCutoff: 700,
    bass: 0.5,
    piano: { density: 0.36, level: 1, lo: 64, hi: 84 },
    box: { density: 0.08, level: 0.6, lo: 76, hi: 88 },
  },
  // holding the seal: a drone that opens up, shimmer that quickens with the hold
  unseal: {
    bpm: 100,
    barsPerChord: 4,
    chords: [{ bass: 39, pad: [51, 58, 62, 65, 70] }],
    scale: [3, 5, 7, 10, 0],
    pad: 1.4,
    padCutoff: 420,
    bass: 0.3,
    box: { density: 0.05, level: 0.75, lo: 79, hi: 96 },
  },
}

/* ───────────── synthesis ───────────── */

interface Out {
  dry: AudioNode
  wet: AudioNode
}

function impulse(ctx: BaseAudioContext, seconds: number, decay: number) {
  const rate = ctx.sampleRate
  const len = Math.floor(rate * seconds)
  const buf = ctx.createBuffer(2, len, rate)
  const pre = Math.floor(rate * 0.018)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    for (let i = pre; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay)
  }
  return buf
}

class Engine {
  ctx: BaseAudioContext
  out: GainNode
  reverbIn: GainNode
  noise: AudioBuffer
  pianoWave: PeriodicWave
  boxWave: PeriodicWave
  wobble: GainNode
  players: Player[] = []

  constructor(ctx: BaseAudioContext, dest: AudioNode) {
    this.ctx = ctx
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.knee.value = 10
    comp.ratio.value = 3
    comp.attack.value = 0.008
    comp.release.value = 0.35
    const warm = ctx.createBiquadFilter()
    warm.type = 'lowpass'
    warm.frequency.value = 7800
    warm.Q.value = 0.4
    this.out = ctx.createGain()
    this.out.gain.value = 0
    this.out.connect(warm).connect(comp).connect(dest)

    const verb = ctx.createConvolver()
    verb.buffer = impulse(ctx, 3.0, 2.8)
    const verbTone = ctx.createBiquadFilter()
    verbTone.type = 'lowpass'
    verbTone.frequency.value = 4800
    this.reverbIn = ctx.createGain()
    this.reverbIn.gain.value = 0.85
    this.reverbIn.connect(verb).connect(verbTone).connect(this.out)

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const nd = this.noise.getChannelData(0)
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1

    // felt piano: a soft, fast-falling harmonic series; music box: sparse odd partials
    const pianoH = [0, 1, 0.42, 0.2, 0.11, 0.06, 0.035, 0.02, 0.012]
    this.pianoWave = ctx.createPeriodicWave(new Float32Array(pianoH.length), new Float32Array(pianoH))
    const boxH = [0, 1, 0.05, 0.14, 0, 0.05]
    this.boxWave = ctx.createPeriodicWave(new Float32Array(boxH.length), new Float32Array(boxH))

    // a slow tape wobble shared by the piano voices
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.21
    this.wobble = ctx.createGain()
    this.wobble.gain.value = 3.2
    lfo.connect(this.wobble)
    lfo.start(0)
  }

  start(scene: Scene, t: number) {
    const p = new Player(this, scene, t)
    this.players.push(p)
    return p
  }

  wetSend(out: Out, node: AudioNode, amount: number) {
    const w = this.ctx.createGain()
    w.gain.value = amount
    node.connect(w).connect(out.wet)
  }

  piano(out: Out, m: number, t: number, vel: number, wet = 0.32) {
    const c = this.ctx
    const f0 = mtof(m)
    const dec = clamp(4.4 - (m - 48) * 0.06, 1.1, 5.2)
    const o = c.createOscillator()
    o.setPeriodicWave(this.pianoWave)
    o.frequency.value = f0
    const o2 = c.createOscillator()
    o2.type = 'sine'
    o2.frequency.value = f0
    o2.detune.value = rand(3, 7)
    const o2g = c.createGain()
    o2g.gain.value = 0.45
    const lp = c.createBiquadFilter()
    lp.type = 'lowpass'
    lp.Q.value = 0.25
    lp.frequency.setValueAtTime(Math.min(f0 * (2.5 + vel * 9) + 500, 6200), t)
    lp.frequency.exponentialRampToValueAtTime(Math.max(f0 * 1.4, 280), t + dec * 0.75)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vel, t + 0.007)
    g.gain.exponentialRampToValueAtTime(vel * 0.32, t + 0.45)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec)
    o.connect(lp)
    o2.connect(o2g).connect(lp)
    lp.connect(g).connect(out.dry)
    this.wetSend(out, g, wet)
    this.wobble.connect(o.detune)
    o.onended = () => {
      try {
        this.wobble.disconnect(o.detune)
      } catch {
        /* already gone */
      }
    }
    o.start(t)
    o2.start(t)
    o.stop(t + dec + 0.05)
    o2.stop(t + dec + 0.05)
    // the felt of the hammer
    const n = c.createBufferSource()
    n.buffer = this.noise
    const nf = c.createBiquadFilter()
    nf.type = 'lowpass'
    nf.frequency.value = 1400
    const ng = c.createGain()
    ng.gain.setValueAtTime(vel * 0.06, t)
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    n.connect(nf).connect(ng).connect(out.dry)
    n.start(t, rand(0, 1.5), 0.05)
  }

  box(out: Out, m: number, t: number, vel: number, wet = 0.55) {
    const c = this.ctx
    const f0 = mtof(m)
    const dec = clamp(2.7 - (m - 72) * 0.055, 0.9, 2.9)
    const o = c.createOscillator()
    o.setPeriodicWave(this.boxWave)
    o.frequency.value = f0
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(vel, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec)
    o.connect(g).connect(out.dry)
    this.wetSend(out, g, wet)
    o.start(t)
    o.stop(t + dec + 0.05)
    // the metallic "ping" of the tine
    if (f0 * 5.4 < 15000) {
      const p = c.createOscillator()
      p.type = 'sine'
      p.frequency.value = f0 * 5.4
      const pg = c.createGain()
      pg.gain.setValueAtTime(vel * 0.1, t)
      pg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
      p.connect(pg).connect(out.dry)
      p.start(t)
      p.stop(t + 0.16)
    }
  }

  pad(out: Out, notes: number[], t: number, dur: number, level: number, cutoff: number) {
    const c = this.ctx
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = cutoff
    f.Q.value = 0.6
    const g = c.createGain()
    const att = Math.min(2.4, dur * 0.4)
    const rel = 3.2
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + att)
    g.gain.setValueAtTime(level, t + dur)
    g.gain.linearRampToValueAtTime(0, t + dur + rel)
    f.connect(g).connect(out.dry)
    this.wetSend(out, g, 0.75)
    const per = 0.5 / notes.length
    for (const m of notes) {
      for (const d of [-7, 7]) {
        const o = c.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = mtof(m)
        o.detune.value = d + rand(-2, 2)
        const og = c.createGain()
        og.gain.value = per
        o.connect(og).connect(f)
        o.start(t)
        o.stop(t + dur + rel + 0.1)
      }
    }
    // the pad breathes: a slow sweep of its brightness
    const lfo = c.createOscillator()
    lfo.frequency.value = rand(0.05, 0.11)
    const lg = c.createGain()
    lg.gain.value = cutoff * 0.3
    lfo.connect(lg).connect(f.frequency)
    lfo.start(t)
    lfo.stop(t + dur + rel)
    return f
  }

  noiseBurst(out: Out, t: number, dur: number, from: number, to: number, level: number, type: BiquadFilterType = 'bandpass', q = 0.8) {
    const c = this.ctx
    const n = c.createBufferSource()
    n.buffer = this.noise
    const f = c.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(from, t)
    f.frequency.exponentialRampToValueAtTime(to, t + dur)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(level, t + dur * 0.22)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    n.connect(f).connect(g).connect(out.dry)
    n.start(t, rand(0, 1.2), dur + 0.05)
  }

  thump(out: Out, t: number, from: number, to: number, level: number, dur: number) {
    const c = this.ctx
    const o = c.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6)
    const g = c.createGain()
    g.gain.setValueAtTime(level, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(out.dry)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  sfx(name: Sfx, t: number) {
    const c = this.ctx
    const dry = c.createGain()
    dry.connect(this.out)
    const out: Out = { dry, wet: this.reverbIn }
    switch (name) {
      case 'fold': // paper folding
        this.noiseBurst(out, t, 0.42, 700, 2600, 0.17)
        break
      case 'flap': // the flap pressed shut
        this.noiseBurst(out, t, 0.12, 1400, 500, 0.1, 'lowpass', 0.7)
        this.thump(out, t, 160, 70, 0.14, 0.12)
        break
      case 'seal': // wax drops, then a small chime: sealed.
        this.thump(out, t, 120, 42, 0.5, 0.34)
        this.noiseBurst(out, t, 0.1, 600, 300, 0.09, 'lowpass', 0.6)
        this.box(out, 81, t + 0.16, 0.16)
        this.box(out, 86, t + 0.28, 0.14)
        this.box(out, 90, t + 0.4, 0.13, 0.7)
        this.pad(out, [62, 66, 69, 73], t + 0.1, 1.4, 0.07, 900)
        break
      case 'crack': // a wax seal breaking
        this.noiseBurst(out, t, 0.07, 3200, 1800, 0.22, 'bandpass', 1.2)
        this.noiseBurst(out, t + 0.05, 0.05, 2600, 1500, 0.13, 'bandpass', 1.2)
        this.thump(out, t, 95, 45, 0.32, 0.25)
        break
      case 'bloom': {
        // the year opens: a harp-like sweep up an Eb major 9 chord
        const notes = [51, 55, 58, 62, 65, 67, 70, 74, 77, 79, 82, 86]
        notes.forEach((m, i) => this.piano(out, m, t + i * 0.075, 0.16 - i * 0.006, 0.45))
        ;[86, 91, 94].forEach((m, i) => this.box(out, m, t + 1.05 + i * 0.16, 0.12))
        this.pad(out, [51, 58, 62, 65, 67], t, 3.5, 0.1, 1100)
        break
      }
      case 'page': // a page turning
        this.noiseBurst(out, t, 0.28, 1800, 4200, 0.075, 'bandpass', 0.6)
        break
    }
  }
}

class Player {
  e: Engine
  def: SceneDef
  scene: Scene
  dry: GainNode
  wet: GainNode
  nextT: number
  step = 0
  chord: Chord
  mel = 0
  boxIdx = 0
  pianoPool: number[]
  boxPool: number[]
  stopped = false
  deadAt = Infinity
  padFilter: BiquadFilterNode | null = null
  param = 0

  constructor(e: Engine, scene: Scene, t0: number) {
    this.e = e
    this.scene = scene
    this.def = SCENES[scene]
    const c = e.ctx
    this.dry = c.createGain()
    this.wet = c.createGain()
    for (const g of [this.dry, this.wet]) {
      g.gain.setValueAtTime(0, t0)
      g.gain.setTargetAtTime(1, t0, 0.9)
    }
    this.dry.connect(e.out)
    this.wet.connect(e.reverbIn)
    this.nextT = t0 + 0.1
    this.chord = this.def.chords[0]
    const pool = (p?: Part) => {
      const xs: number[] = []
      if (p) for (let m = p.lo; m <= p.hi; m++) if (this.def.scale.includes(m % 12)) xs.push(m)
      return xs
    }
    this.pianoPool = pool(this.def.piano)
    this.boxPool = pool(this.def.box)
    this.mel = Math.floor(this.pianoPool.length / 2)
    this.boxIdx = Math.floor(this.boxPool.length / 2)
  }

  get out(): Out {
    return { dry: this.dry, wet: this.wet }
  }

  release(t: number) {
    this.stopped = true
    for (const g of [this.dry, this.wet]) {
      g.gain.cancelScheduledValues(t)
      g.gain.setValueAtTime(g.gain.value, t)
      g.gain.setTargetAtTime(0, t, 0.8)
    }
    this.deadAt = t + 6
  }

  dispose() {
    this.dry.disconnect()
    this.wet.disconnect()
  }

  setParam(p: number) {
    this.param = p
    if (this.padFilter) this.padFilter.frequency.setTargetAtTime(this.def.padCutoff + p * 2600, this.e.ctx.currentTime, 0.12)
  }

  scheduleUntil(until: number) {
    if (this.stopped) return
    const eighth = 60 / this.def.bpm / 2
    while (this.nextT < until) {
      this.play(this.step, this.nextT, eighth)
      this.step++
      this.nextT += eighth
    }
  }

  /** a random walk over the scale that lands on chord tones on strong beats */
  walk(pool: number[], idx: number, strong: boolean) {
    if (!pool.length) return 0
    let n = idx + pick([-3, -2, -1, -1, -1, 0, 1, 1, 1, 2, 3])
    if (n < 0) n = -n
    if (n > pool.length - 1) n = 2 * (pool.length - 1) - n
    n = clamp(n, 0, pool.length - 1)
    if (strong) {
      const pcs = new Set([this.chord.bass % 12, ...this.chord.pad.map((m) => m % 12)])
      for (const d of [0, 1, -1, 2, -2]) {
        const k = n + d
        if (k >= 0 && k < pool.length && pcs.has(pool[k] % 12)) return k
      }
    }
    return n
  }

  play(step: number, t: number, eighth: number) {
    const d = this.def
    const e = this.e
    const out = this.out
    const chordLen = d.barsPerChord * 8
    const pos = step % 8
    const bar = Math.floor(step / 8)
    const human = () => t + rand(-0.012, 0.016)

    if (step % chordLen === 0) {
      this.chord = d.chords[Math.floor(step / chordLen) % d.chords.length]
      this.padFilter = e.pad(out, this.chord.pad, t, chordLen * eighth + 1.4, 0.11 * d.pad, d.padCutoff + this.param * 2600)
      if (d.bass) e.piano(out, this.chord.bass, t, 0.2 * d.bass, 0.25)
    }

    // breathe: every fourth bar is quieter, like the end of a phrase
    const phrase = bar % 4 === 3 ? 0.45 : 1
    const accent = [1, 0.35, 0.7, 0.35, 0.9, 0.35, 0.65, 0.45][pos]
    const strong = pos === 0 || pos === 4

    if (d.piano && Math.random() < d.piano.density * accent * phrase) {
      this.mel = this.walk(this.pianoPool, this.mel, strong)
      const m = this.pianoPool[this.mel]
      const vel = (0.16 + rand(-0.03, 0.03) + (strong ? 0.03 : 0)) * d.piano.level
      e.piano(out, m, human(), vel)
      // now and then a softer third underneath
      if (Math.random() < 0.18 && this.mel >= 2) e.piano(out, this.pianoPool[this.mel - 2], human(), vel * 0.6)
    }

    const boxDensity = this.scene === 'unseal' ? 0.05 + this.param * 0.9 : (d.box?.density ?? 0)
    if (d.box && Math.random() < boxDensity * (this.scene === 'unseal' ? 1 : accent * phrase)) {
      this.boxIdx = this.walk(this.boxPool, this.boxIdx, strong)
      e.box(out, this.boxPool[this.boxIdx], human(), (0.1 + rand(-0.02, 0.02)) * d.box.level)
    }

    if (d.arp) {
      const tones = [...this.chord.pad, this.chord.pad[1] + 12, this.chord.pad[2] + 12]
      const i = step % tones.length
      if (Math.random() < d.arp.density * (pos % 2 === 0 ? 1 : 0.7) * phrase) e.piano(out, tones[i] + 12, human(), 0.09 * d.arp.level, 0.4)
    }
  }
}

/* ───────────── the live mixer (one per app) ───────────── */

let engine: Engine | null = null
let ctx: AudioContext | null = null
let current: Player | null = null
let enabled = true
let hidden = false
let lastSound = 0
const holds = new Set<object>()
const stack: { scene: Scene | null }[] = []

function ensure(): Engine | null {
  if (engine) return engine
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx = new AC({ latencyHint: 'playback' })
  engine = new Engine(ctx, ctx.destination)
  window.setInterval(tick, 120)
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden
    apply()
  })
  if (Capacitor.isNativePlatform()) {
    void CapApp.addListener('pause', () => {
      hidden = true
      apply()
    })
    void CapApp.addListener('resume', () => {
      hidden = false
      apply()
    })
  }
  return engine
}

function tick() {
  if (!engine || !ctx || ctx.state !== 'running') return
  const t = ctx.currentTime
  for (const p of engine.players) p.scheduleUntil(t + 0.5)
  engine.players = engine.players.filter((p) => {
    if (t < p.deadAt) return true
    p.dispose()
    return false
  })
  // nothing playing for a while → let the audio hardware sleep
  if (!current && !engine.players.length && performance.now() - lastSound > 8000) void ctx.suspend()
}

function apply() {
  const want = enabled ? (stack[stack.length - 1]?.scene ?? null) : null
  if (!engine && !want) return
  const e = ensure()
  if (!e || !ctx) return
  const t = ctx.currentTime
  if (want !== (current?.scene ?? null)) {
    current?.release(t)
    current = want ? e.start(want, t + 0.05) : null
    lastSound = performance.now()
  }
  const muted = holds.size > 0
  e.out.gain.cancelScheduledValues(t)
  e.out.gain.setTargetAtTime(muted ? 0 : VOLUME, t, muted ? 0.06 : 0.4)
  if (hidden) void ctx.suspend()
  else if (ctx.state !== 'running' && (current || performance.now() - lastSound < 8000)) void ctx.resume()
}

export function setMusicEnabled(on: boolean) {
  enabled = on
  apply()
}

/** Ask for a scene while this component is mounted (topmost request wins). */
export function useScene(scene: Scene | null, active = true) {
  const entry = useRef<{ scene: Scene | null } | null>(null)
  useEffect(() => {
    if (!active) return
    const e = { scene }
    entry.current = e
    stack.push(e)
    apply()
    return () => {
      const i = stack.lastIndexOf(e)
      if (i >= 0) stack.splice(i, 1)
      entry.current = null
      apply()
    }
  }, [active])
  useEffect(() => {
    if (entry.current && entry.current.scene !== scene) {
      entry.current.scene = scene
      apply()
    }
  }, [scene])
}

/** Silence everything while active (recording, dictation, a voice note playing). */
export function useMusicHold(active: boolean) {
  useEffect(() => {
    if (!active) return
    const token = {}
    holds.add(token)
    apply()
    return () => {
      holds.delete(token)
      apply()
    }
  }, [active])
}

export function sfx(name: Sfx) {
  if (!enabled || hidden || holds.size) return
  const e = ensure()
  if (!e || !ctx) return
  lastSound = performance.now()
  if (ctx.state !== 'running') void ctx.resume()
  e.out.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.05)
  e.sfx(name, ctx.currentTime + 0.02)
}

/** 0..1 while the year's seal is being held */
export function setUnsealProgress(p: number) {
  if (current?.scene === 'unseal' && Math.abs(current.param - p) > 0.01) current.setParam(p)
}

/* ───────────── offline render, for level checks during development ───────────── */

export async function analyse(what: Scene | Sfx, seconds = 20) {
  const rate = 44100
  const off = new OfflineAudioContext(2, rate * seconds, rate)
  const e = new Engine(off, off.destination)
  e.out.gain.value = VOLUME
  if (what in SCENES) {
    const p = e.start(what as Scene, 0)
    p.scheduleUntil(seconds)
  } else e.sfx(what as Sfx, 0.05)
  const buf = await off.startRendering()
  const d = buf.getChannelData(0)
  let peak = 0
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    const v = Math.abs(d[i])
    if (v > peak) peak = v
    sum += d[i] * d[i]
  }
  const db = (v: number) => Math.round(20 * Math.log10(Math.max(v, 1e-9)) * 10) / 10
  return { what, peakDb: db(peak), rmsDb: db(Math.sqrt(sum / d.length)) }
}

if (import.meta.env.DEV)
  (window as unknown as { __music: unknown }).__music = {
    analyse,
    state: () => ({ ctx: ctx?.state ?? 'none', scene: current?.scene ?? null, players: engine?.players.length ?? 0, gain: engine?.out.gain.value, holds: holds.size, stack: stack.map((s) => s.scene) }),
  }
