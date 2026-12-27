// Zero-external-asset WebAudio procedural soundscape & SFX module
// Persists mute/volume in localStorage ('campus.sfxMuted', 'campus.sfxVolume')

const MUTED_KEY = 'campus.sfxMuted'
const VOLUME_KEY = 'campus.sfxVolume'

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v }

function readStorage(key, fallback) {
 try {
  const v = localStorage.getItem(key)
  return v === null ? fallback : v
 } catch { return fallback }
}

function writeStorage(key, value) {
 try { localStorage.setItem(key, String(value)) } catch {}
}

export function createAudio(toast) {
 let ctx = null
 let master = null
 let noiseBuf = null
 let ambNode = null
 let ambFilter = null
 let ambGain = null
 let muted = ['1', 'true'].includes(readStorage(MUTED_KEY, '0'))
 const storedVol = parseFloat(readStorage(VOLUME_KEY, '0.7'))
 let volume = clamp(Number.isFinite(storedVol) ? storedVol : 0.7, 0, 1)
 let paused = false
 let unlocked = false
 let birdTimer = 2.4
 let cicadaTimer = 1.6
 let cricketTimer = 1.2
 let gustTimer = 3.5

 function applyMaster() {
  if (!master || !ctx) return
  const target = muted || paused ? 0 : volume
  try {
   master.gain.setTargetAtTime(target, ctx.currentTime, 0.025)
  } catch { master.gain.value = target }
 }

 function ensureContext() {
  if (ctx) return ctx
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)
  if (!AC) return null
  try {
   ctx = new AC()
   master = ctx.createGain()
   master.gain.value = muted || paused ? 0 : volume
   master.connect(ctx.destination)
   const len = Math.max(1, Math.floor(ctx.sampleRate * 2))
   noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
   const data = noiseBuf.getChannelData(0)
   let b0 = 0, b1 = 0, b2 = 0
   for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.997 * b0 + w * 0.029
    b1 = 0.985 * b1 + w * 0.032
    b2 = 0.950 * b2 + w * 0.048
    data[i] = clamp((b0 + b1 + b2 + w * 0.18) * 1.4, -1, 1)
   }
  } catch {
   ctx = master = noiseBuf = null
  }
  return ctx
 }

 function unlock() {
  const c = ensureContext()
  if (!c) return false
  if (c.state === 'suspended') {
   c.resume().then(() => { unlocked = true; applyMaster() }).catch(() => {})
  } else if (c.state === 'running') {
   unlocked = true
  }
  return c.state === 'running'
 }

 if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  const onGesture = () => {
   unlock()
   if (unlocked) {
    window.removeEventListener('pointerdown', onGesture, true)
    window.removeEventListener('keydown', onGesture, true)
   }
  }
  window.addEventListener('pointerdown', onGesture, true)
  window.addEventListener('keydown', onGesture, true)
 }

 function ready() {
  if (muted || paused) return null
  const c = ensureContext()
  if (!c) return null
  if (c.state === 'suspended') {
   c.resume().catch(() => {})
   return null
  }
  return c.state === 'running' ? c : null
 }

 function tone(c, type, f0, f1, start, dur, peak, dest = master) {
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(f0, start)
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dur)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.linearRampToValueAtTime(peak, start + Math.min(0.012, dur * 0.2))
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(g); g.connect(dest)
  osc.start(start); osc.stop(start + dur + 0.02)
 }

 function noiseBurst(c, start, dur, peak, filterType, freq0, freq1, q = 1.2) {
  if (!noiseBuf) return
  const src = c.createBufferSource()
  src.buffer = noiseBuf
  src.loop = true
  const f = c.createBiquadFilter()
  f.type = filterType
  f.frequency.setValueAtTime(freq0, start)
  if (freq1 && freq1 !== freq0) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq1), start + dur)
  f.Q.value = q
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, start)
  g.gain.linearRampToValueAtTime(peak, start + Math.min(0.012, dur * 0.25))
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  src.connect(f); f.connect(g); g.connect(master)
  src.start(start, Math.random() * 1.4, dur + 0.03)
 }

 function playStep(surface = 'stone') {
  const c = ready(); if (!c) return
  const t = c.currentTime, j = 0.9 + Math.random() * 0.2
  if (surface === 'grass') {
   noiseBurst(c, t, 0.09, 0.11, 'bandpass', 2200 * j, 1500 * j, 0.9)
   tone(c, 'sine', 95 * j, 55, t, 0.05, 0.05)
  } else if (surface === 'wood') {
   tone(c, 'triangle', 340 * j, 145 * j, t, 0.065, 0.14)
   noiseBurst(c, t, 0.05, 0.10, 'bandpass', 720 * j, 420 * j, 2.2)
  } else if (surface === 'snow') {
   noiseBurst(c, t, 0.11, 0.13, 'bandpass', 2900 * j, 1800 * j, 2.4)
   noiseBurst(c, t + 0.02, 0.08, 0.08, 'lowpass', 700 * j, 360 * j, 0.8)
  } else if (surface === 'track') {
   tone(c, 'sine', 160 * j, 68 * j, t, 0.075, 0.14)
   noiseBurst(c, t, 0.055, 0.07, 'bandpass', 1100 * j, 700 * j, 1.4)
  } else {
   tone(c, 'sine', 145 * j, 72 * j, t, 0.05, 0.11)
   noiseBurst(c, t, 0.045, 0.12, 'bandpass', 1550 * j, 900 * j, 1.6)
  }
 }

 function playBikeBell() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  for (const off of [0, 0.095]) {
   for (const [freq, amp, dur] of [[2120, 0.16, 0.42], [3210, 0.10, 0.34], [4680, 0.06, 0.24]]) {
    tone(c, 'sine', freq, freq * 0.996, t + off, dur, amp)
   }
  }
 }

 function playClick() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  tone(c, 'triangle', 980, 340, t, 0.028, 0.14)
  noiseBurst(c, t, 0.02, 0.09, 'highpass', 2200, 1800, 0.9)
 }

 function playSwish() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  noiseBurst(c, t, 0.24, 0.22, 'bandpass', 2800, 920, 1.8)
  noiseBurst(c, t + 0.06, 0.18, 0.12, 'bandpass', 1900, 1200, 2.2)
  tone(c, 'sine', 660, 880, t + 0.09, 0.16, 0.08)
 }

 function playRim() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  tone(c, 'triangle', 345, 290, t, 0.17, 0.20)
  tone(c, 'sine', 618, 590, t, 0.14, 0.12)
  tone(c, 'sine', 1140, 1080, t, 0.10, 0.07)
  noiseBurst(c, t, 0.045, 0.14, 'bandpass', 1400, 600, 2.0)
 }

 function playRacket() {
  const c = ready(); if (!c) return
  const t = c.currentTime, j = 0.94 + Math.random() * 0.12
  tone(c, 'triangle', 580 * j, 195 * j, t, 0.075, 0.20)
  tone(c, 'sine', 1320 * j, 920 * j, t, 0.06, 0.09)
  noiseBurst(c, t, 0.04, 0.13, 'bandpass', 2400 * j, 1200 * j, 2.5)
 }

 function playStamp() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  tone(c, 'sine', 155, 52, t, 0.11, 0.28)
  noiseBurst(c, t, 0.065, 0.18, 'bandpass', 950, 420, 1.3)
  tone(c, 'triangle', 523.25, 523.25, t + 0.08, 0.14, 0.11)
  tone(c, 'triangle', 659.25, 659.25, t + 0.15, 0.22, 0.12)
 }

 function playChime() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((f, i) => {
   tone(c, 'sine', f, f, t + i * 0.075, 0.42, 0.13)
   tone(c, 'triangle', f * 2, f * 2, t + i * 0.075, 0.24, 0.04)
  })
 }

 function playShutter() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  noiseBurst(c, t, 0.032, 0.22, 'bandpass', 3200, 1400, 1.4)
  tone(c, 'square', 1100, 420, t, 0.02, 0.07)
  noiseBurst(c, t + 0.058, 0.042, 0.16, 'bandpass', 2100, 900, 1.8)
  tone(c, 'triangle', 680, 260, t + 0.058, 0.03, 0.07)
 }

 function playLaugh() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  const pitches = [620, 760, 700, 860]
  pitches.forEach((f, i) => {
   const s = t + i * 0.095
   const osc = c.createOscillator()
   const lfo = c.createOscillator()
   const lfoG = c.createGain()
   const g = c.createGain()
   osc.type = 'sine'
   osc.frequency.setValueAtTime(f * 0.92, s)
   osc.frequency.exponentialRampToValueAtTime(f * 1.12, s + 0.045)
   osc.frequency.exponentialRampToValueAtTime(f * 0.88, s + 0.088)
   lfo.frequency.value = 18
   lfoG.gain.value = 16
   lfo.connect(lfoG); lfoG.connect(osc.frequency)
   g.gain.setValueAtTime(0.0001, s)
   g.gain.linearRampToValueAtTime(0.14, s + 0.018)
   g.gain.exponentialRampToValueAtTime(0.0001, s + 0.088)
   osc.connect(g); g.connect(master)
   osc.start(s); lfo.start(s)
   osc.stop(s + 0.1); lfo.stop(s + 0.1)
  })
 }

 function playWhistle() {
  const c = ready(); if (!c) return
  const t = c.currentTime
  const osc = c.createOscillator(), lfo = c.createOscillator()
  const lfoG = c.createGain(), g = c.createGain()
  osc.type = 'sine'; osc.frequency.setValueAtTime(2680, t)
  osc.frequency.linearRampToValueAtTime(2840, t + 0.06)
  osc.frequency.setValueAtTime(2780, t + 0.28)
  lfo.frequency.value = 34; lfoG.gain.value = 95
  lfo.connect(lfoG); lfoG.connect(osc.frequency)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(0.17, t + 0.025)
  g.gain.setValueAtTime(0.15, t + 0.26)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
  osc.connect(g); g.connect(master)
  osc.start(t); lfo.start(t)
  osc.stop(t + 0.36); lfo.stop(t + 0.36)
 }

 function ensureAmbience(c) {
  if (ambNode || !noiseBuf) return
  ambNode = c.createBufferSource()
  ambNode.buffer = noiseBuf
  ambNode.loop = true
  ambFilter = c.createBiquadFilter()
  ambFilter.type = 'bandpass'
  ambFilter.frequency.value = 460
  ambFilter.Q.value = 0.85
  ambGain = c.createGain()
  ambGain.gain.value = 0
  ambNode.connect(ambFilter); ambFilter.connect(ambGain); ambGain.connect(master)
  ambNode.start()
 }

 function triggerCue(c, kind, gainScale) {
  const t = c.currentTime
  if (kind === 'bird') {
   const base = 2300 + Math.random() * 900
   tone(c, 'sine', base, base * 1.24, t, 0.085, 0.032 * gainScale)
   tone(c, 'sine', base * 1.18, base * 0.94, t + 0.11, 0.095, 0.026 * gainScale)
  } else if (kind === 'cicada') {
   const osc = c.createOscillator(), am = c.createOscillator()
   const amG = c.createGain(), g = c.createGain()
   osc.type = 'triangle'; osc.frequency.value = 4300 + Math.random() * 450
   am.frequency.value = 16 + Math.random() * 6; amG.gain.value = 0.012 * gainScale
   g.gain.setValueAtTime(0.0001, t)
   g.gain.linearRampToValueAtTime(0.018 * gainScale, t + 0.25)
   g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95)
   am.connect(amG); amG.connect(g.gain); osc.connect(g); g.connect(master)
   osc.start(t); am.start(t); osc.stop(t + 1.0); am.stop(t + 1.0)
  } else if (kind === 'cricket') {
   const f = 4050 + Math.random() * 260
   for (let i = 0; i < 3; i++) tone(c, 'sine', f, f, t + i * 0.065, 0.042, 0.024 * gainScale)
  } else if (kind === 'gust') {
   noiseBurst(c, t, 1.35, 0.036 * gainScale, 'bandpass', 320 + Math.random() * 140, 220, 2.6)
  }
 }

 function updateAmbience(season = 'spring', period = 0, indoor = false, dt = 0.016) {
  if (!ctx || ctx.state !== 'running' || muted || paused) {
   if (ambGain && ctx) {
    try { ambGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08) } catch {}
   }
   return
  }
  ensureAmbience(ctx)
  if (!ambGain || !ambFilter) return
  const step = clamp(Number(dt) || 0, 0, 0.1)
  const isNight = period === 2 || period === 'night'
  const bedFreq = indoor ? 310 : season === 'winter' ? 350 : season === 'autumn' ? 620 : season === 'summer' ? 520 : 460
  const baseGain = season === 'winter' ? 0.038 : season === 'autumn' ? 0.028 : 0.018
  const targetGain = baseGain * (indoor ? 0.22 : 1) * (isNight ? 0.72 : 1)
  ambFilter.frequency.setTargetAtTime(bedFreq, ctx.currentTime, 0.25)
  ambGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.25)
  const cueScale = indoor ? 0.22 : 1
  if (isNight && season !== 'winter') {
   if ((cricketTimer -= step) <= 0) {
    triggerCue(ctx, 'cricket', cueScale); cricketTimer = 2.4 + Math.random() * 3.8
   }
  } else if (season === 'spring') {
   if ((birdTimer -= step) <= 0) {
    triggerCue(ctx, 'bird', cueScale); birdTimer = 3.2 + Math.random() * 4.5
   }
  } else if (season === 'summer') {
   if ((cicadaTimer -= step) <= 0) {
    triggerCue(ctx, 'cicada', cueScale); cicadaTimer = 2.2 + Math.random() * 3.2
   }
  } else if (season === 'autumn' || season === 'winter') {
   if ((gustTimer -= step) <= 0) {
    triggerCue(ctx, 'gust', cueScale * (season === 'winter' ? 1.25 : 0.85))
    gustTimer = 4.0 + Math.random() * 5.0
   }
  }
 }

 function setMuted(val, silent = false) {
  muted = !!val
  writeStorage(MUTED_KEY, muted ? '1' : '0')
  applyMaster()
  if (!silent && toast) toast(muted ? '音效已静音' : '音效已开启')
  return muted
 }

 function setVolume(val) {
  volume = clamp(Number(val) || 0, 0, 1)
  writeStorage(VOLUME_KEY, volume.toFixed(2))
  applyMaster()
  return volume
 }

 function setPaused(val) { paused = !!val; applyMaster() }
 function dispose() {
  try { ambNode?.stop(); ctx?.close?.() } catch {}
  ambNode = ambFilter = ambGain = master = ctx = null
 }

 return {
  unlock, isMuted: () => muted, setMuted, toggleMute: () => setMuted(!muted),
  getVolume: () => volume, setVolume, setPaused, updateAmbience, dispose,
  playStep, playBikeBell, playClick, playSwish, playRim, playRacket,
  playStamp, playChime, playShutter, playLaugh, playWhistle,
 }
}
