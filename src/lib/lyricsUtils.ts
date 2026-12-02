import type { LyricFontStyle, LyricLine } from '../types'

export interface ScriptProfile {
  id: string
  label: string
  rtl: boolean
  cjk: boolean
  sansFont: string
  serifFont: string
  googleSans?: string
  googleSerif?: string
}

const SCRIPT_DETECTORS: Array<{
  regex: RegExp
  profile: ScriptProfile
}> = [
  {
    regex: /[\u0D00-\u0D7F]/,
    profile: {
      id: 'malayalam',
      label: 'Malayalam · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Malayalam", "Malayalam Sangam MN"',
      serifFont: '"Noto Serif Malayalam", "Malayalam MN"',
      googleSans: 'Noto+Sans+Malayalam:wght@500;700',
      googleSerif: 'Noto+Serif+Malayalam:wght@500;700',
    },
  },
  {
    regex: /[\u0900-\u097F]/,
    profile: {
      id: 'devanagari',
      label: 'Devanagari · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Devanagari", "Kohinoor Devanagari"',
      serifFont: '"Noto Serif Devanagari", "Kohinoor Devanagari"',
      googleSans: 'Noto+Sans+Devanagari:wght@500;700',
      googleSerif: 'Noto+Serif+Devanagari:wght@500;700',
    },
  },
  {
    regex: /[\u0B80-\u0BFF]/,
    profile: {
      id: 'tamil',
      label: 'Tamil · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Tamil", "Tamil Sangam MN"',
      serifFont: '"Noto Serif Tamil", "Tamil MN"',
      googleSans: 'Noto+Sans+Tamil:wght@500;700',
      googleSerif: 'Noto+Serif+Tamil:wght@500;700',
    },
  },
  {
    regex: /[\u0C00-\u0C7F]/,
    profile: {
      id: 'telugu',
      label: 'Telugu · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Telugu", "Kohinoor Telugu"',
      serifFont: '"Noto Serif Telugu", "Telugu MN"',
      googleSans: 'Noto+Sans+Telugu:wght@500;700',
      googleSerif: 'Noto+Serif+Telugu:wght@500;700',
    },
  },
  {
    regex: /[\u0C80-\u0CFF]/,
    profile: {
      id: 'kannada',
      label: 'Kannada · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Kannada", "Kannada Sangam MN"',
      serifFont: '"Noto Serif Kannada", "Kannada MN"',
      googleSans: 'Noto+Sans+Kannada:wght@500;700',
      googleSerif: 'Noto+Serif+Kannada:wght@500;700',
    },
  },
  {
    regex: /[\u0980-\u09FF]/,
    profile: {
      id: 'bengali',
      label: 'Bengali · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Bengali", "Bangla Sangam MN"',
      serifFont: '"Noto Serif Bengali", "Bangla MN"',
      googleSans: 'Noto+Sans+Bengali:wght@500;700',
      googleSerif: 'Noto+Serif+Bengali:wght@500;700',
    },
  },
  {
    regex: /[\u0A80-\u0AFF]/,
    profile: {
      id: 'gujarati',
      label: 'Gujarati · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Gujarati", "Kohinoor Gujarati"',
      serifFont: '"Noto Serif Gujarati", "Gujarati MT"',
      googleSans: 'Noto+Sans+Gujarati:wght@500;700',
      googleSerif: 'Noto+Serif+Gujarati:wght@500;700',
    },
  },
  {
    regex: /[\u0A00-\u0A7F]/,
    profile: {
      id: 'gurmukhi',
      label: 'Gurmukhi · LTR',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans Gurmukhi", "Gurmukhi Sangam MN"',
      serifFont: '"Noto Serif Gurmukhi", "Gurmukhi MN"',
      googleSans: 'Noto+Sans+Gurmukhi:wght@500;700',
      googleSerif: 'Noto+Serif+Gurmukhi:wght@500;700',
    },
  },
  {
    regex: /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/,
    profile: {
      id: 'arabic',
      label: 'Arabic / Urdu · RTL',
      rtl: true,
      cjk: false,
      sansFont: '"Noto Sans Arabic", "Geeza Pro"',
      serifFont: '"Noto Naskh Arabic", "Geeza Pro"',
      googleSans: 'Noto+Sans+Arabic:wght@500;700',
      googleSerif: 'Noto+Naskh+Arabic:wght@500;700',
    },
  },
  {
    regex: /[\u0590-\u05FF]/,
    profile: {
      id: 'hebrew',
      label: 'Hebrew · RTL',
      rtl: true,
      cjk: false,
      sansFont: '"Noto Sans Hebrew", "Arial Hebrew"',
      serifFont: '"Noto Serif Hebrew", "Arial Hebrew"',
      googleSans: 'Noto+Sans+Hebrew:wght@500;700',
      googleSerif: 'Noto+Serif+Hebrew:wght@500;700',
    },
  },
  {
    regex: /[\u3040-\u30FF]/,
    profile: {
      id: 'japanese',
      label: 'Japanese · CJK',
      rtl: false,
      cjk: true,
      sansFont: '"Noto Sans JP", "Hiragino Sans"',
      serifFont: '"Noto Serif JP", "Hiragino Mincho ProN"',
      googleSans: 'Noto+Sans+JP:wght@500;700',
      googleSerif: 'Noto+Serif+JP:wght@500;700',
    },
  },
  {
    regex: /[\uAC00-\uD7AF]/,
    profile: {
      id: 'korean',
      label: 'Korean · Hangul',
      rtl: false,
      cjk: false,
      sansFont: '"Noto Sans KR", "Apple SD Gothic Neo"',
      serifFont: '"Noto Serif KR", "AppleMyungjo"',
      googleSans: 'Noto+Sans+KR:wght@500;700',
      googleSerif: 'Noto+Serif+KR:wght@500;700',
    },
  },
  {
    regex: /[\u4E00-\u9FFF]/,
    profile: {
      id: 'chinese',
      label: 'Chinese · CJK',
      rtl: false,
      cjk: true,
      sansFont: '"Noto Sans SC", "PingFang SC"',
      serifFont: '"Noto Serif SC", "Songti SC"',
      googleSans: 'Noto+Sans+SC:wght@500;700',
      googleSerif: 'Noto+Serif+SC:wght@500;700',
    },
  },
]

const LATIN_PROFILE: ScriptProfile = {
  id: 'latin',
  label: 'Latin · LTR',
  rtl: false,
  cjk: false,
  sansFont: '"Plus Jakarta Sans"',
  serifFont: '"Newsreader", Georgia',
  googleSerif: 'Newsreader:ital,opsz,wght@0,6..72,500..700;1,6..72,500',
}

export function detectTextRTL(text: string): boolean {
  return /[\u0590-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)
}

export function detectTextCJK(text: string): boolean {
  return /[\u3040-\u30FF\u3400-\u9FFF]/.test(text)
}

export function detectLyricsScripts(lines: LyricLine[]): {
  profiles: ScriptProfile[]
  label: string
  hasRtl: boolean
  hasCjk: boolean
} {
  const combined = lines.map((l) => l.text).join('\n')
  const matched: ScriptProfile[] = []
  for (const { regex, profile } of SCRIPT_DETECTORS) {
    if (regex.test(combined)) {
      matched.push(profile)
    }
  }
  if (matched.length === 0) {
    return {
      profiles: [LATIN_PROFILE],
      label: LATIN_PROFILE.label,
      hasRtl: false,
      hasCjk: false,
    }
  }
  const hasRtl = matched.some((p) => p.rtl)
  const hasCjk = matched.some((p) => p.cjk)
  const label =
    matched.length === 1
      ? matched[0].label
      : `${matched.map((m) => m.label.split(' · ')[0]).slice(0, 2).join(' + ')} · Multi-script`

  return { profiles: [LATIN_PROFILE, ...matched], label, hasRtl, hasCjk }
}

/**
 * Returns the full Canvas font-family stack for the detected script(s) and chosen style.
 */
export function buildLyricFontFamily(
  fontStyle: LyricFontStyle,
  profiles: ScriptProfile[],
): string {
  const primary = profiles.map((p) =>
    fontStyle === 'serif' ? p.serifFont : p.sansFont,
  )
  const fallback =
    fontStyle === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  return [...primary, fallback].join(', ')
}

const loadedFontSpecs = new Set<string>()

/**
 * Dynamically requests and caches Google Fonts for detected non-Latin scripts
 * (or Editorial Serif), resolving gracefully when offline so rendering never blocks.
 */
export async function ensureScriptFontsLoaded(
  lines: LyricLine[],
  fontStyle: LyricFontStyle,
): Promise<void> {
  if (typeof document === 'undefined') return
  const { profiles } = detectLyricsScripts(lines)
  const familiesToLoad: string[] = []

  for (const profile of profiles) {
    const spec = fontStyle === 'serif' ? profile.googleSerif : profile.googleSans
    if (spec && !loadedFontSpecs.has(spec)) {
      familiesToLoad.push(spec)
      loadedFontSpecs.add(spec)
    }
  }

  if (familiesToLoad.length === 0) return

  const query = familiesToLoad.map((f) => `family=${f}`).join('&')
  const href = `https://fonts.googleapis.com/css2?${query}&display=swap`

  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  document.head.appendChild(link)

  // Wait briefly for font load without ever blocking offline PWA rendering
  await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => setTimeout(resolve, 1800)),
  ])
}

let lineUidCounter = 1
export function makeLyricId(): string {
  return `ly-${Date.now().toString(36)}-${lineUidCounter++}`
}

/**
 * Parses either LRC-formatted synced lyrics (`[mm:ss.xx] line`) or plain text
 * (one lyric line per row, auto-distributed cleanly across `[trimStart, trimEnd]`).
 */
export function parseLyricsInput(
  rawText: string,
  trimStart: number,
  trimEnd: number,
): LyricLine[] {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (rawLines.length === 0) return []

  const lrcTagRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g
  const metaTagRegex = /^\[(ar|ti|al|by|offset|re|ve|length):.*\]$/i

  const parsedLrc: LyricLine[] = []
  let foundAnyTimestamp = false

  for (const row of rawLines) {
    if (metaTagRegex.test(row)) continue
    const matches = Array.from(row.matchAll(lrcTagRegex))
    if (matches.length > 0) {
      foundAnyTimestamp = true
      const text = row.replace(lrcTagRegex, '').trim()
      if (!text) continue
      for (const m of matches) {
        const mins = Number(m[1])
        const secs = Number(m[2])
        const fracStr = m[3] ?? '0'
        const frac = Number(fracStr) / Math.pow(10, fracStr.length)
        const time = +(mins * 60 + secs + frac).toFixed(2)
        parsedLrc.push({ id: makeLyricId(), time, text })
      }
    }
  }

  if (foundAnyTimestamp && parsedLrc.length > 0) {
    return parsedLrc.sort((a, b) => a.time - b.time)
  }

  // Plain text: distribute cleanly across the trimmed clip window as a starting point
  const clipSpan = Math.max(2, trimEnd - trimStart)
  const leadIn = Math.min(0.6, clipSpan * 0.05)
  const usable = Math.max(1, clipSpan - leadIn - 0.6)
  const step = usable / rawLines.length

  return rawLines.map((text, idx) => ({
    id: makeLyricId(),
    time: +(trimStart + leadIn + idx * step).toFixed(2),
    text,
  }))
}

export function formatLrcTime(sec: number): string {
  const clamped = Math.max(0, sec)
  const m = Math.floor(clamped / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(clamped % 60)
    .toString()
    .padStart(2, '0')
  const cs = Math.floor((clamped % 1) * 100)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}.${cs}`
}

export function formatShortTimestamp(sec: number): string {
  const clamped = Math.max(0, sec)
  const m = Math.floor(clamped / 60)
  const s = Math.floor(clamped % 60)
    .toString()
    .padStart(2, '0')
  const tenths = Math.floor((clamped % 1) * 10)
  return `${m}:${s}.${tenths}`
}

export function exportLyricsAsLrc(lines: LyricLine[]): string {
  return [...lines]
    .sort((a, b) => a.time - b.time)
    .map((line) => `[${formatLrcTime(line.time)}] ${line.text}`)
    .join('\n')
}

export const DEMO_LYRICS: LyricLine[] = [
  { id: 'demo-1', time: 0.5, text: 'Slow down the evening sky tonight' },
  { id: 'demo-2', time: 3.1, text: 'Amber waves drifting across the tide' },
  { id: 'demo-3', time: 5.8, text: 'Every soft chord lingers in the air' },
  { id: 'demo-4', time: 8.6, text: 'Holding onto melodies we used to share' },
  { id: 'demo-5', time: 11.4, text: 'Let the rhythm fade into the shoreline' },
  { id: 'demo-6', time: 13.8, text: 'Quiet echoes glowing in the twilight' },
]
