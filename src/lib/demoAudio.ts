/**
 * Synthesizes a warm, musical 24-second chill lo-fi instrumental track completely
 * offline via Web Audio math — zero network fetches, works in offline PWA mode,
 * and gives rich bass, warm Rhodes chords, and crisp percussion for the EQ visualizer.
 */
export function createDemoAudioBuffer(audioCtx: AudioContext): AudioBuffer {
  const sampleRate = audioCtx.sampleRate || 48000
  const durationSec = 24
  const totalSamples = Math.floor(sampleRate * durationSec)
  const buffer = audioCtx.createBuffer(2, totalSamples, sampleRate)
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(1)

  const bpm = 90
  const beatDur = 60 / bpm // 0.6667s
  const barDur = beatDur * 4 // 2.6667s

  // Warm lush maj7 / min9 chord progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
  const chords = [
    [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    [164.81, 196.0, 246.94, 293.66, 392.0], // Em7
    [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
    [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
  ]
  const bassNotes = [87.31, 82.41, 73.42, 65.41]
  // Gentle melody motif frequencies
  const melody = [
    523.25, 0, 659.25, 587.33, 523.25, 0, 440.0, 493.88,
    523.25, 0, 783.99, 659.25, 587.33, 0, 523.25, 0,
  ]

  // Deterministic PRNG for warm snare/hat noise
  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed / 2147483647) * 2 - 1
  }

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate
    const barIdx = Math.floor(t / barDur) % chords.length
    const barTime = t % barDur
    const beatFloat = t / beatDur
    const beatInBar = Math.floor(beatFloat) % 4
    const beatTime = t % beatDur
    const eighthTime = t % (beatDur / 2)
    const eighthIdx = Math.floor(t / (beatDur / 2)) % melody.length

    // 1. Warm Rhodes-like FM electric piano chord
    const chordEnv =
      Math.min(1, barTime / 0.035) * Math.exp(-barTime * 0.62) * (0.82 + 0.18 * Math.sin(2 * Math.PI * 3.5 * t))
    const chord = chords[barIdx]
    let padL = 0
    let padR = 0
    for (let n = 0; n < chord.length; n++) {
      const f = chord[n]
      const mod = Math.sin(2 * Math.PI * f * 2 * t) * 0.35 * Math.exp(-barTime * 2.2)
      const voice = Math.sin(2 * Math.PI * f * t + mod) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t)
      const pan = n % 2 === 0 ? 0.62 : 0.38
      padL += voice * pan
      padR += voice * (1 - pan)
    }
    padL *= (chordEnv * 0.14) / chord.length * 3.2
    padR *= (chordEnv * 0.14) / chord.length * 3.2

    // 2. Deep warm sub-bass on beat 0 and syncopated beat 2.5
    const bassFreq = bassNotes[barIdx]
    const bassHitTime = barTime < beatDur * 2.5 ? barTime : barTime - beatDur * 2.5
    const bassEnv = Math.min(1, bassHitTime / 0.02) * Math.exp(-bassHitTime * 1.4)
    const bass =
      (Math.sin(2 * Math.PI * bassFreq * t) + 0.22 * Math.sin(2 * Math.PI * bassFreq * 2 * t)) *
      bassEnv *
      0.34

    // 3. Punchy lo-fi kick on beats 0 and 2 (plus light ghost kick at 3.5)
    let kick = 0
    const kickTrigger = beatInBar === 0 || beatInBar === 2
    if (kickTrigger && beatTime < 0.26) {
      const pitch = 46 + 98 * Math.exp(-beatTime * 26)
      const env = Math.exp(-beatTime * 11.5)
      kick = Math.sin(2 * Math.PI * pitch * beatTime) * env * 0.52
    } else if (beatInBar === 3 && beatTime > beatDur * 0.5) {
      const kt = beatTime - beatDur * 0.5
      const pitch = 48 + 80 * Math.exp(-kt * 28)
      kick = Math.sin(2 * Math.PI * pitch * kt) * Math.exp(-kt * 14) * 0.32
    }

    // 4. Crisp brushed snare on beats 1 and 3
    let snare = 0
    if ((beatInBar === 1 || beatInBar === 3) && beatTime < 0.18) {
      const body = Math.sin(2 * Math.PI * 195 * beatTime) * Math.exp(-beatTime * 24)
      const noise = rand() * Math.exp(-beatTime * 20)
      snare = (body * 0.22 + noise * 0.24) * 0.9
    }

    // 5. Shimmering hi-hat on 8th notes (drives upper EQ frequencies!)
    let hat = 0
    if (eighthTime < 0.065) {
      const accent = Math.floor(t / (beatDur / 2)) % 2 === 0 ? 1 : 0.55
      hat = rand() * Math.exp(-eighthTime * 65) * 0.14 * accent
    }

    // 6. Soft bell pluck melody
    let lead = 0
    const melFreq = melody[eighthIdx]
    if (melFreq > 0 && t > barDur) {
      const melEnv = Math.min(1, eighthTime / 0.012) * Math.exp(-eighthTime * 5.2)
      lead =
        (Math.sin(2 * Math.PI * melFreq * t) + 0.3 * Math.sin(2 * Math.PI * melFreq * 3 * t) * Math.exp(-eighthTime * 12)) *
        melEnv *
        0.14
    }

    // Gentle intro/outro smoothing across full track
    const masterEnv =
      Math.min(1, t / 0.4) * Math.min(1, (durationSec - t) / 0.8)

    // Soft tanh warmth limiter
    const mixL = (padL + bass + kick + snare * 0.95 + hat * 0.85 + lead * 1.1) * masterEnv
    const mixR = (padR + bass + kick + snare * 1.05 + hat * 1.15 + lead * 0.9) * masterEnv

    left[i] = Math.tanh(mixL * 1.15) * 0.88
    right[i] = Math.tanh(mixR * 1.15) * 0.88
  }

  return buffer
}
