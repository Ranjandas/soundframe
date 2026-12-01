/**
 * Deterministic radix-2 Cooley-Tukey FFT and perceptual EQ spectrum analyzer.
 * Shared by both live Canvas playback and offline WebCodecs video export
 * so preview and exported MP4 match 1:1 with zero frame drift.
 */

const FFT_SIZE = 1024
const HALF_FFT = FFT_SIZE >> 1

// Precompute Hann window once
const HANN_WINDOW = new Float32Array(FFT_SIZE)
for (let i = 0; i < FFT_SIZE; i++) {
  HANN_WINDOW[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1)))
}

// Precompute bit-reversal indices
const BIT_REV = new Uint16Array(FFT_SIZE)
{
  const bits = Math.log2(FFT_SIZE)
  for (let i = 0; i < FFT_SIZE; i++) {
    let x = i
    let r = 0
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1)
      x >>= 1
    }
    BIT_REV[i] = r
  }
}

// Reusable scratch buffers (safe for single-threaded main/worker execution)
const scratchRe = new Float32Array(FFT_SIZE)
const scratchIm = new Float32Array(FFT_SIZE)
const magnitudes = new Float32Array(HALF_FFT)

function runFFT(re: Float32Array, im: Float32Array): void {
  // Bit-reversal permutation
  for (let i = 0; i < FFT_SIZE; i++) {
    const j = BIT_REV[i]
    if (j > i) {
      const tr = re[i]
      re[i] = re[j]
      re[j] = tr
      const ti = im[i]
      im[i] = im[j]
      im[j] = ti
    }
  }

  // Butterfly stages
  for (let len = 2; len <= FFT_SIZE; len <<= 1) {
    const halfLen = len >> 1
    const angle = (-2 * Math.PI) / len
    const wStepRe = Math.cos(angle)
    const wStepIm = Math.sin(angle)

    for (let i = 0; i < FFT_SIZE; i += len) {
      let wRe = 1
      let wIm = 0
      for (let j = 0; j < halfLen; j++) {
        const uIdx = i + j
        const vIdx = uIdx + halfLen
        const vRe = re[vIdx] * wRe - im[vIdx] * wIm
        const vIm = re[vIdx] * wIm + im[vIdx] * wRe

        re[vIdx] = re[uIdx] - vRe
        im[vIdx] = im[uIdx] - vIm
        re[uIdx] += vRe
        im[uIdx] += vIm

        const nextWRe = wRe * wStepRe - wIm * wStepIm
        wIm = wRe * wStepIm + wIm * wStepRe
        wRe = nextWRe
      }
    }
  }
}

/**
 * Computes normalized [0..1] EQ bar energies at a given audio timestamp (seconds).
 * Applies smooth asymmetric attack/release temporal smoothing when prevBars is passed.
 */
export function computeSpectrumAtTime(
  buffer: AudioBuffer | null,
  timeSec: number,
  barCount: number,
  prevBars?: Float32Array,
  fadeGain = 1,
): Float32Array {
  const out = prevBars && prevBars.length === barCount ? prevBars : new Float32Array(barCount)

  if (!buffer) {
    // Gentle idle floor when no audio is loaded
    for (let i = 0; i < barCount; i++) {
      out[i] *= 0.85
    }
    return out
  }

  const sr = buffer.sampleRate
  const ch0 = buffer.getChannelData(0)
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null
  const totalSamples = ch0.length

  const centerSample = Math.floor(timeSec * sr)
  const startSample = centerSample - HALF_FFT

  // Fill windowed mono mix
  for (let i = 0; i < FFT_SIZE; i++) {
    const idx = startSample + i
    let s = 0
    if (idx >= 0 && idx < totalSamples) {
      s = ch1 ? 0.5 * (ch0[idx] + ch1[idx]) : ch0[idx]
    }
    scratchRe[i] = s * fadeGain * HANN_WINDOW[i]
    scratchIm[i] = 0
  }

  runFFT(scratchRe, scratchIm)

  // Magnitude spectrum (normalized)
  const invN = 2 / FFT_SIZE
  for (let k = 0; k < HALF_FFT; k++) {
    const r = scratchRe[k]
    const im = scratchIm[k]
    magnitudes[k] = Math.sqrt(r * r + im * im) * invN
  }

  // Logarithmic frequency mapping from 48 Hz to 8.2 kHz (where musical energy lives)
  const minFreq = 48
  const maxFreq = Math.min(8200, sr * 0.42)
  const logMin = Math.log(minFreq)
  const logMax = Math.log(maxFreq)
  const binHz = sr / FFT_SIZE

  const attack = 0.62
  const release = 0.24

  for (let b = 0; b < barCount; b++) {
    const f0 = Math.exp(logMin + ((logMax - logMin) * b) / barCount)
    const f1 = Math.exp(logMin + ((logMax - logMin) * (b + 1)) / barCount)

    let k0 = Math.max(1, Math.floor(f0 / binHz))
    let k1 = Math.min(HALF_FFT - 1, Math.ceil(f1 / binHz))
    if (k1 < k0) k1 = k0

    // Peak + average blend inside frequency band
    let sum = 0
    let peak = 0
    for (let k = k0; k <= k1; k++) {
      const m = magnitudes[k]
      sum += m
      if (m > peak) peak = m
    }
    const avg = sum / (k1 - k0 + 1)
    const raw = avg * 0.45 + peak * 0.55

    // Perceptual high-shelf tilt so upper-mids & hi-hats stay lively across full EQ width
    const bandFrac = b / Math.max(1, barCount - 1)
    const tilt = 1 + Math.pow(bandFrac, 1.35) * 3.4

    // Convert to dB-like perceptual curve
    const db = 20 * Math.log10(raw * tilt + 1e-5)
    // Map -62 dB .. -8 dB -> 0 .. 1
    const norm = Math.max(0, Math.min(1, (db + 62) / 52))
    // Slight musical gamma curve so transients punch clearly
    const shaped = Math.pow(norm, 1.25)

    const prev = out[b] || 0
    const alpha = shaped > prev ? attack : release
    out[b] = prev + (shaped - prev) * alpha
  }

  return out
}

/**
 * Extracts normalized [0..1] amplitude peaks for the visual waveform trimmer.
 */
export function extractWaveformPeaks(buffer: AudioBuffer, binCount = 160): number[] {
  const ch0 = buffer.getChannelData(0)
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null
  const total = ch0.length
  const samplesPerBin = Math.max(1, Math.floor(total / binCount))
  const peaks: number[] = new Array(binCount).fill(0)

  let globalMax = 0.001
  for (let b = 0; b < binCount; b++) {
    const start = b * samplesPerBin
    const end = Math.min(total, start + samplesPerBin)
    // Stride for fast extraction even on long 5-minute WAV files
    const step = Math.max(1, Math.floor((end - start) / 128))
    let maxAbs = 0
    for (let i = start; i < end; i += step) {
      const v = ch1 ? Math.abs(0.5 * (ch0[i] + ch1[i])) : Math.abs(ch0[i])
      if (v > maxAbs) maxAbs = v
    }
    peaks[b] = maxAbs
    if (maxAbs > globalMax) globalMax = maxAbs
  }

  for (let b = 0; b < binCount; b++) {
    peaks[b] = Math.max(0.06, peaks[b] / globalMax)
  }
  return peaks
}

/**
 * Computes fade gain [0..1] at a given relative clip time.
 */
export function computeFadeGain(
  clipElapsed: number,
  clipDuration: number,
  fadeIn: number,
  fadeOut: number,
): number {
  let gain = 1
  if (fadeIn > 0 && clipElapsed < fadeIn) {
    const t = Math.max(0, clipElapsed / fadeIn)
    // Smooth cosine curve
    gain *= 0.5 - 0.5 * Math.cos(Math.PI * t)
  }
  const remaining = clipDuration - clipElapsed
  if (fadeOut > 0 && remaining < fadeOut) {
    const t = Math.max(0, remaining / fadeOut)
    gain *= 0.5 - 0.5 * Math.cos(Math.PI * t)
  }
  return gain
}
