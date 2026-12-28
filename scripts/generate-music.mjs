import { writeFileSync, mkdirSync } from 'node:fs'

const SR = 44100
const OUT = '/tmp/v0-workspace'
const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12)

function createBuffers(seconds) {
  const n = Math.ceil(seconds * SR)
  return { L: new Float32Array(n), R: new Float32Array(n), n }
}

function addNote(buf, { midi, start, duration, gain = 0.1, pan = 0, voice = 'piano' }) {
  const f = midiToFreq(midi)
  const startSample = Math.max(0, Math.floor(start * SR))
  const totalSeconds = duration + (voice === 'pad' ? 2.2 : voice === 'celesta' ? 1.6 : 0.9)
  const length = Math.min(buf.n - startSample, Math.floor(totalSeconds * SR))
  const theta = ((pan + 1) * Math.PI) / 4
  const gl = Math.cos(theta) * gain
  const gr = Math.sin(theta) * gain

  const piano = [1, 0.42, 0.2, 0.1, 0.055, 0.03]
  const celesta = [1, 0.28, 0.16, 0.06, 0.02]
  const pad = [1, 0.38, 0.16, 0.08, 0.03]
  const weights = voice === 'piano' ? piano : voice === 'celesta' ? celesta : pad

  for (let i = 0; i < length; i++) {
    const t = i / SR
    let env = 0
    if (voice === 'piano') {
      const attack = Math.min(1, t / 0.012)
      const decay = Math.exp(-t / (duration * 0.72 + 0.35))
      const release = t > duration ? Math.max(0, 1 - (t - duration) / 0.9) : 1
      env = attack * decay * release * release
    } else if (voice === 'celesta') {
      const attack = Math.min(1, t / 0.004)
      env = attack * Math.exp(-t / (duration * 0.85 + 0.45))
      if (t > duration) env *= Math.max(0, 1 - (t - duration) / 1.6)
    } else {
      const attack = Math.min(1, t / 1.15)
      const release = t > duration ? Math.max(0, 1 - (t - duration) / 2.2) : 1
      env = attack * release * (0.86 + 0.14 * Math.sin(2 * Math.PI * 0.21 * t + midi))
    }
    if (env <= 0.00001) continue
    let sample = 0
    for (let h = 0; h < weights.length; h++) {
      const k = h + 1
      const partialEnv = voice === 'piano' ? Math.exp(-t * k * 0.32) : 1
      sample += weights[h] * partialEnv * Math.sin(2 * Math.PI * f * k * t + h * 0.7)
    }
    if (voice === 'pad') {
      sample = sample * 0.7 + 0.3 * Math.sin(2 * Math.PI * f * 1.003 * t + 1.1)
    }
    const s = sample * env
    buf.L[startSample + i] += s * gl
    buf.R[startSample + i] += s * gr
  }
}

function addSpace(buf, mix = 0.38) {
  const taps = [
    { d: 0.023, g: 0.34 }, { d: 0.041, g: 0.28 }, { d: 0.067, g: 0.22 }, { d: 0.101, g: 0.17 },
    { d: 0.163, g: 0.13 }, { d: 0.239, g: 0.1 }, { d: 0.353, g: 0.075 }, { d: 0.487, g: 0.05 },
  ]
  const wetL = new Float32Array(buf.n)
  const wetR = new Float32Array(buf.n)
  for (const { d, g } of taps) {
    const ds = Math.floor(d * SR)
    for (let i = ds; i < buf.n; i++) {
      wetL[i] += (buf.L[i - ds] * 0.82 + buf.R[i - ds] * 0.18) * g
      wetR[i] += (buf.R[i - ds] * 0.82 + buf.L[i - ds] * 0.18) * g
    }
  }
  for (let i = 0; i < buf.n; i++) {
    buf.L[i] += wetL[i] * mix * 2.2
    buf.R[i] += wetR[i] * mix * 2.2
  }
}

function finish(buf, fadeOut = 3.5) {
  let peak = 0
  for (let i = 0; i < buf.n; i++) peak = Math.max(peak, Math.abs(buf.L[i]), Math.abs(buf.R[i]))
  const scale = peak > 0 ? 0.86 / peak : 1
  const fadeIn = 0.8 * SR
  const fadeSamples = fadeOut * SR
  for (let i = 0; i < buf.n; i++) {
    let g = scale
    if (i < fadeIn) g *= Math.sin((i / fadeIn) * Math.PI * 0.5) ** 2
    if (i > buf.n - fadeSamples) {
      const p = (buf.n - i) / fadeSamples
      g *= Math.max(0, Math.min(1, p)) ** 2
    }
    buf.L[i] *= g
    buf.R[i] *= g
  }
}

function writeWav(path, buf) {
  const dataSize = buf.n * 4
  const out = Buffer.alloc(44 + dataSize)
  out.write('RIFF', 0)
  out.writeUInt32LE(36 + dataSize, 4)
  out.write('WAVE', 8)
  out.write('fmt ', 12)
  out.writeUInt32LE(16, 16)
  out.writeUInt16LE(1, 20)
  out.writeUInt16LE(2, 22)
  out.writeUInt32LE(SR, 24)
  out.writeUInt32LE(SR * 4, 28)
  out.writeUInt16LE(4, 32)
  out.writeUInt16LE(16, 34)
  out.write('data', 36)
  out.writeUInt32LE(dataSize, 40)
  let o = 44
  for (let i = 0; i < buf.n; i++) {
    out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(buf.L[i] * 32767))), o)
    out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(buf.R[i] * 32767))), o + 2)
    o += 4
  }
  writeFileSync(path, out)
}

/* Track 1 — Candlelight Overture: a warm piano-and-celesta waltz in F major. */
function trackOne() {
  const beat = 60 / 84
  const bar = beat * 3
  const bars = 32
  const length = bars * bar + 4.5
  const buf = createBuffers(length)
  const progression = [
    { bass: 41, chord: [53, 57, 60, 64, 67] },
    { bass: 40, chord: [52, 55, 60, 62, 64] },
    { bass: 38, chord: [50, 53, 57, 60, 64] },
    { bass: 34, chord: [46, 50, 53, 57, 62] },
    { bass: 33, chord: [45, 48, 53, 57, 60] },
    { bass: 34, chord: [46, 50, 53, 57, 60, 62] },
    { bass: 31, chord: [43, 46, 50, 53, 57] },
    { bass: 36, chord: [48, 52, 55, 58, 62] },
  ]
  const melodyA = [
    [0, 0, 72, 1.5], [0, 1.5, 69, 0.5], [0, 2, 65, 1],
    [1, 0, 67, 1], [1, 1, 69, 1], [1, 2, 72, 1],
    [2, 0, 74, 1.5], [2, 1.5, 72, 0.5], [2, 2, 69, 1],
    [3, 0, 65, 2], [3, 2, 62, 1],
    [4, 0, 64, 1], [4, 1, 65, 1], [4, 2, 69, 1],
    [5, 0, 72, 1.5], [5, 1.5, 74, 0.5], [5, 2, 77, 1],
    [6, 0, 76, 1], [6, 1, 74, 1], [6, 2, 72, 1],
    [7, 0, 69, 2], [7, 2, 67, 1],
  ]
  const melodyB = [
    [0, 0, 77, 1], [0, 1, 76, 1], [0, 2, 74, 1],
    [1, 0, 72, 1.5], [1, 1.5, 69, 0.5], [1, 2, 67, 1],
    [2, 0, 65, 1], [2, 1, 69, 1], [2, 2, 72, 1],
    [3, 0, 74, 1.5], [3, 1.5, 72, 0.5], [3, 2, 69, 1],
    [4, 0, 69, 1], [4, 1, 72, 1], [4, 2, 76, 1],
    [5, 0, 77, 1.5], [5, 1.5, 76, 0.5], [5, 2, 74, 1],
    [6, 0, 72, 1], [6, 1, 69, 1], [6, 2, 67, 1],
    [7, 0, 65, 2.5],
  ]

  for (let b = 0; b < bars; b++) {
    const t = b * bar
    const chordIndex = b % 8
    const { bass, chord } = progression[chordIndex]
    const section = Math.floor(b / 8)
    const isLast = b >= bars - 2

    for (const m of chord.slice(0, 4)) {
      addNote(buf, { midi: m - 12, start: t, duration: bar * 0.96, gain: 0.036, pan: (m % 5) / 6 - 0.4, voice: 'pad' })
    }
    if (isLast) {
      addNote(buf, { midi: bass, start: t, duration: bar * 0.9, gain: 0.15, pan: -0.08, voice: 'piano' })
      chord.slice(0, 4).forEach((m, i) => {
        addNote(buf, { midi: m, start: t + 0.04 * i + 0.08, duration: bar * 0.85, gain: 0.065, pan: (i - 1.5) * 0.16, voice: 'piano' })
      })
      continue
    }

    addNote(buf, { midi: bass, start: t, duration: beat * 1.9, gain: 0.17, pan: -0.12, voice: 'piano' })
    addNote(buf, { midi: bass + 12, start: t + beat * 0.02, duration: beat * 1.4, gain: 0.07, pan: -0.04, voice: 'piano' })
    for (const offset of [1, 2]) {
      chord.slice(0, 4).forEach((m, i) => {
        addNote(buf, {
          midi: m + (offset === 2 && i === 3 ? 12 : 0),
          start: t + beat * offset + i * 0.012,
          duration: beat * 0.62,
          gain: offset === 1 ? 0.058 : 0.048,
          pan: (i - 1.5) * 0.2,
          voice: 'piano',
        })
      })
    }
    if (section >= 1) {
      const arp = [chord[2] + 12, chord[3] + 12, chord[4] + 12, chord[3] + 12]
      arp.forEach((m, i) => {
        addNote(buf, { midi: m, start: t + i * beat * 0.75, duration: 0.5, gain: 0.042, pan: i % 2 ? 0.34 : -0.34, voice: 'celesta' })
      })
    }
    const phrase = section === 0 || section === 2 ? melodyA : melodyB
    for (const [mb, off, m, d] of phrase) {
      if (mb !== chordIndex) continue
      const octave = section === 3 ? -12 : 0
      addNote(buf, { midi: m + octave, start: t + off * beat, duration: d * beat * 0.95, gain: 0.155, pan: 0.05, voice: 'piano' })
      if (section >= 1) {
        addNote(buf, { midi: m + octave + 12, start: t + off * beat + 0.015, duration: d * beat * 0.7, gain: 0.04, pan: 0.28, voice: 'celesta' })
      }
    }
    if (section === 2 && chordIndex >= 4) {
      addNote(buf, { midi: chord[4] + 24, start: t + beat * 1.5, duration: 0.7, gain: 0.035, pan: -0.25, voice: 'celesta' })
    }
  }

  const endT = bars * bar
  ;[41, 53, 57, 60, 64, 67, 72].forEach((m, i) => {
    addNote(buf, { midi: m, start: endT + i * 0.07, duration: 3.2 - i * 0.12, gain: i === 0 ? 0.13 : 0.075, pan: (i - 3) * 0.11, voice: i > 4 ? 'celesta' : 'piano' })
  })
  for (const m of [53, 57, 60, 64]) {
    addNote(buf, { midi: m - 12, start: endT, duration: 3.2, gain: 0.035, voice: 'pad' })
  }
  addSpace(buf, 0.42)
  finish(buf, 3.8)
  writeWav(`${OUT}/candlelight-overture.wav`, buf)
}

/* Track 2 — The Year in Us: a tender, reflective piano piece in A minor. */
function trackTwo() {
  const beat = 60 / 64
  const bar = beat * 4
  const bars = 24
  const length = bars * bar + 5
  const buf = createBuffers(length)
  const progression = [
    { bass: 33, chord: [45, 52, 57, 60, 64, 71] },
    { bass: 29, chord: [41, 48, 52, 57, 60, 64] },
    { bass: 36, chord: [48, 55, 59, 64, 67, 71] },
    { bass: 31, chord: [43, 50, 55, 59, 62, 64] },
    { bass: 33, chord: [45, 52, 57, 60, 64, 71] },
    { bass: 29, chord: [41, 48, 52, 57, 60, 64] },
    { bass: 38, chord: [50, 53, 57, 60, 64, 65] },
    { bass: 31, chord: [43, 50, 57, 60, 62, 64] },
  ]
  const melody = [
    { 0: [[0, 76, 1.5], [1.5, 72, 0.75], [2.5, 71, 1.5]], 1: [[0, 69, 2], [2.5, 67, 1]], 2: [[0, 64, 1.5], [1.5, 67, 0.75], [2.5, 71, 1.5]], 3: [[0, 74, 2.5], [3, 71, 1]] },
    { 0: [[0, 72, 1.5], [1.5, 71, 0.75], [2.5, 69, 1.5]], 1: [[0, 72, 2], [2.5, 64, 1]], 2: [[0, 65, 1.5], [1.5, 69, 0.75], [2.5, 72, 1.5]], 3: [[0, 71, 2.5], [3, 67, 1]] },
    { 0: [[0, 76, 1.5], [1.5, 79, 0.75], [2.5, 76, 1.5]], 1: [[0, 72, 2], [2.5, 69, 1]], 2: [[0, 74, 1.5], [1.5, 72, 0.75], [2.5, 69, 1.5]], 3: [[0, 71, 2.5], [3, 74, 1]] },
  ]

  for (let b = 0; b < bars; b++) {
    const t = b * bar
    const chordIndex = b % 8
    const { bass, chord } = progression[chordIndex]
    const section = Math.floor(b / 8)
    const intro = b < 2

    addNote(buf, { midi: bass, start: t, duration: bar * 0.98, gain: 0.075, pan: 0, voice: 'pad' })
    addNote(buf, { midi: bass + 12, start: t + 0.05, duration: bar * 0.95, gain: 0.055, pan: -0.2, voice: 'pad' })
    chord.slice(2, 5).forEach((m, i) => {
      addNote(buf, { midi: m, start: t + 0.04 * i, duration: bar * 0.97, gain: 0.036, pan: -0.35 + i * 0.32, voice: 'pad' })
    })

    const arpPattern = [0, 1, 2, 3, 4, 3, 2, 1]
    const arpGain = intro ? 0.045 : section === 2 ? 0.07 : 0.062
    arpPattern.forEach((idx, step) => {
      if (intro && step % 2 === 1) return
      const m = chord[idx % chord.length] + (idx >= 4 ? 12 : 0)
      addNote(buf, {
        midi: m,
        start: t + step * (beat / 2) + (step % 2) * 0.012,
        duration: beat * 0.85,
        gain: arpGain * (step === 0 ? 1.2 : 1),
        pan: -0.3 + idx * 0.14,
        voice: 'piano',
      })
    })
    if (!intro) {
      addNote(buf, { midi: bass + 12, start: t, duration: beat * 2.2, gain: 0.115, pan: -0.06, voice: 'piano' })
      const phrase = melody[section % melody.length]
      const notes = phrase[chordIndex] ?? []
      for (const [off, m, d] of notes) {
        const shift = section === 2 && chordIndex >= 4 ? 12 : 0
        addNote(buf, { midi: m + shift, start: t + off * beat, duration: d * beat * 0.98, gain: 0.15, pan: 0.08, voice: 'piano' })
      }
    }
    if (section === 2 && chordIndex >= 2) {
      addNote(buf, { midi: chord[chord.length - 1] + 24, start: t + beat * 1.5, duration: 1.1, gain: 0.032, pan: 0.3, voice: 'celesta' })
      addNote(buf, { midi: chord[chord.length - 2] + 24, start: t + beat * 3, duration: 0.9, gain: 0.026, pan: -0.3, voice: 'celesta' })
    }
  }

  const endT = bars * bar
  ;[33, 45, 52, 57, 60, 64, 69, 76].forEach((m, i) => {
    addNote(buf, { midi: m, start: endT + i * 0.08, duration: 3.6 - i * 0.15, gain: i === 0 ? 0.12 : 0.065, pan: (i - 3.5) * 0.1, voice: i > 5 ? 'celesta' : 'piano' })
  })
  for (const m of [45, 52, 57, 60, 64]) {
    addNote(buf, { midi: m, start: endT, duration: 3.8, gain: 0.038, voice: 'pad' })
  }
  addSpace(buf, 0.48)
  finish(buf, 4.5)
  writeWav(`${OUT}/the-year-in-us.wav`, buf)
}

mkdirSync(OUT, { recursive: true })
const t0 = Date.now()
trackOne()
console.log('track one done', ((Date.now() - t0) / 1000).toFixed(1) + 's')
trackTwo()
console.log('track two done', ((Date.now() - t0) / 1000).toFixed(1) + 's')
