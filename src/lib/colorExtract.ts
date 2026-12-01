import type { ExtractedPalette } from '../types'

interface RGB {
  r: number
  g: number
  b: number
}

interface HSL {
  h: number
  s: number
  l: number
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '')
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const num = parseInt(full, 16)
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  }
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / d + 2
        break
      case bn:
        h = (rn - gn) / d + 4
        break
    }
    h *= 60
  }

  return { h, s, l }
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  const hn = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1))
  const m = l - c / 2
  let r = 0
  let g = 0
  let b = 0

  if (hn < 60) [r, g, b] = [c, x, 0]
  else if (hn < 120) [r, g, b] = [x, c, 0]
  else if (hn < 180) [r, g, b] = [0, c, x]
  else if (hn < 240) [r, g, b] = [0, x, c]
  else if (hn < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  }
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function lightenHex(hex: string, amount = 0.2): string {
  const hsl = rgbToHsl(hexToRgb(hex))
  return rgbToHex(
    hslToRgb({
      h: hsl.h,
      s: Math.min(1, hsl.s * 0.95),
      l: Math.min(0.92, hsl.l + amount),
    }),
  )
}

/**
 * Extracts a harmonious accent color, deep backdrop tint, and 5 curated
 * swatches directly from the uploaded photo using hue-bucket quantization.
 */
export function extractPaletteFromImage(img: HTMLImageElement): ExtractedPalette {
  const sampleSize = 64
  const canvas = document.createElement('canvas')
  canvas.width = sampleSize
  canvas.height = sampleSize
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    return {
      accent: '#f59e0b',
      backdropTint: '#1a1410',
      swatches: ['#f59e0b', '#fb7185', '#38bdf8', '#34d399', '#e4e4e7'],
    }
  }

  ctx.drawImage(img, 0, 0, sampleSize, sampleSize)
  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize)

  interface Bucket {
    count: number
    score: number
    rSum: number
    gSum: number
    bSum: number
  }

  // 18 hue buckets (20 deg each) + 1 neutral bucket
  const buckets: Bucket[] = Array.from({ length: 19 }, () => ({
    count: 0,
    score: 0,
    rSum: 0,
    gSum: 0,
    bSum: 0,
  }))

  let totalR = 0
  let totalG = 0
  let totalB = 0
  let totalPx = 0

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a < 128) continue
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    totalR += r
    totalG += g
    totalB += b
    totalPx++

    const hsl = rgbToHsl({ r, g, b })
    const idx = hsl.s < 0.14 ? 18 : Math.floor((hsl.h % 360) / 20)
    const bucket = buckets[idx]
    bucket.count++
    bucket.rSum += r
    bucket.gSum += g
    bucket.bSum += b

    // Prefer vibrant mid-luminance tones for the music player EQ accent
    const lumScore = 1 - Math.abs(hsl.l - 0.56) * 1.5
    const satScore = hsl.s * 1.6
    bucket.score += Math.max(0.05, satScore * Math.max(0.15, lumScore))
  }

  const ranked = buckets
    .map((b, idx) => ({ ...b, idx }))
    .filter((b) => b.count > 4)
    .sort((a, b) => b.score - a.score)

  const makeBrightAccent = (rgb: RGB): string => {
    const hsl = rgbToHsl(rgb)
    // Ensure high legibility & visual pop on dark player UI
    const tuned: HSL = {
      h: hsl.h,
      s: hsl.s < 0.12 ? hsl.s : Math.max(0.52, Math.min(0.88, hsl.s * 1.15)),
      l: Math.max(0.55, Math.min(0.72, hsl.l < 0.45 ? 0.6 : hsl.l)),
    }
    return rgbToHex(hslToRgb(tuned))
  }

  const swatches: string[] = []
  for (const b of ranked) {
    if (swatches.length >= 5) break
    const avgRgb: RGB = {
      r: b.rSum / b.count,
      g: b.gSum / b.count,
      b: b.bSum / b.count,
    }
    const candidate = makeBrightAccent(avgRgb)
    // Avoid near-duplicate swatches
    const isDup = swatches.some((existing) => {
      const c1 = hexToRgb(existing)
      const c2 = hexToRgb(candidate)
      const dist = Math.hypot(c1.r - c2.r, c1.g - c2.g, c1.b - c2.b)
      return dist < 42
    })
    if (!isDup) swatches.push(candidate)
  }

  // Always offer crisp ivory/white as an option if fewer than 5 swatches
  const fallbacks = ['#f59e0b', '#f4f4f5', '#38bdf8', '#fb7185', '#34d399']
  for (const fb of fallbacks) {
    if (swatches.length >= 5) break
    if (!swatches.includes(fb)) swatches.push(fb)
  }

  const primaryAccent = swatches[0] || '#f59e0b'

  // Deep tinted backdrop color based on overall average photo tone
  const avgOverall: RGB =
    totalPx > 0
      ? { r: totalR / totalPx, g: totalG / totalPx, b: totalB / totalPx }
      : { r: 24, g: 24, b: 30 }
  const bgHsl = rgbToHsl(avgOverall)
  const backdropTint = rgbToHex(
    hslToRgb({
      h: bgHsl.h,
      s: Math.min(0.45, bgHsl.s * 0.7),
      l: 0.11,
    }),
  )

  return {
    accent: primaryAccent,
    backdropTint,
    swatches,
  }
}
