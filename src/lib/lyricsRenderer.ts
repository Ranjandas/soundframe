import { hexWithAlpha } from './colorExtract'
import {
  buildLyricFontFamily,
  detectLyricsScripts,
  detectTextCJK,
  detectTextRTL,
} from './lyricsUtils'
import type { LyricLine, LyricsConfig } from '../types'

interface ActiveLyricState {
  idx: number
  progress: number
  beforeStart: boolean
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

/**
 * Wraps text across Latin, Indic (Malayalam, Devanagari, Tamil, etc.), Arabic RTL,
 * and CJK scripts without breaking ligatures or mid-word characters.
 */
function wrapLyricText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const trimmed = text.trim()
  if (!trimmed) return ['']
  if (ctx.measureText(trimmed).width <= maxWidth) return [trimmed]

  const isCjk = detectTextCJK(trimmed)
  let tokens: string[]
  if (isCjk && typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' })
    tokens = Array.from(segmenter.segment(trimmed), (s) => s.segment)
  } else if (isCjk) {
    tokens = Array.from(trimmed)
  } else {
    tokens = trimmed.split(/(\s+)/).filter(Boolean)
  }

  const rows: string[] = []
  let current = ''

  for (const tok of tokens) {
    const candidate = current + tok
    if (current && ctx.measureText(candidate.trim()).width > maxWidth) {
      rows.push(current.trim())
      current = tok.trimStart()
    } else {
      current = candidate
    }
  }
  if (current.trim()) rows.push(current.trim())

  return rows.length > 0 ? rows : [trimmed]
}

function resolveActiveLyric(
  sortedLines: LyricLine[],
  trackTime: number,
  trimEnd: number,
): ActiveLyricState {
  let idx = -1
  for (let i = 0; i < sortedLines.length; i++) {
    if (trackTime >= sortedLines[i].time) {
      idx = i
    } else {
      break
    }
  }

  if (idx === -1) {
    return { idx: 0, progress: 0, beforeStart: true }
  }

  const start = sortedLines[idx].time
  const nextTime =
    idx < sortedLines.length - 1 ? sortedLines[idx + 1].time : trimEnd
  const end = Math.max(start + 0.4, Math.min(trimEnd, nextTime))
  const span = Math.max(0.35, end - start)
  const progress = Math.max(0, Math.min(1, (trackTime - start) / span))

  return { idx, progress, beforeStart: false }
}

function drawWordReveal(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  fontSize: number,
  fontFamily: string,
  progress: number,
  rtl: boolean,
  accentColor: string,
): void {
  ctx.save()
  ctx.font = `700 ${fontSize}px ${fontFamily}`
  ctx.direction = rtl ? 'rtl' : 'ltr'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'

  const rows = wrapLyricText(ctx, text, maxWidth).slice(0, 3)
  const lineH = fontSize * 1.38
  const totalH = rows.length * lineH
  const startY = centerY - totalH / 2 + lineH / 2

  const totalChars = rows.reduce((sum, r) => sum + r.length, 0) || 1
  let seenChars = 0

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const row = rows[rIdx]
    const rowY = startY + rIdx * lineH
    const rowW = ctx.measureText(row).width
    const rowLeft = centerX - rowW / 2

    const rowStartFrac = seenChars / totalChars
    const rowEndFrac = (seenChars + row.length) / totalChars
    const rowProg = Math.max(
      0,
      Math.min(
        1,
        (progress - rowStartFrac) / Math.max(0.01, rowEndFrac - rowStartFrac),
      ),
    )
    seenChars += row.length

    // 1. Dimmed unrevealed lyric text
    ctx.fillStyle = 'rgba(255, 255, 255, 0.30)'
    ctx.fillText(row, centerX, rowY)

    // 2. Smooth progressive clip reveal (sweeps LTR or RTL automatically)
    if (rowProg > 0) {
      ctx.save()
      const clipW = rowW * rowProg
      const clipX = rtl ? rowLeft + (rowW - clipW) : rowLeft
      ctx.beginPath()
      ctx.rect(clipX - 6, rowY - lineH * 0.68, clipW + 12, lineH * 1.36)
      ctx.clip()
      ctx.fillStyle = '#ffffff'
      ctx.shadowColor = hexWithAlpha(accentColor, 0.85)
      ctx.shadowBlur = 18
      ctx.fillText(row, centerX, rowY)
      ctx.restore()
    }
  }

  ctx.restore()
}

export interface DrawLyricsParams {
  ctx: CanvasRenderingContext2D
  lyrics: LyricsConfig
  trackTime: number
  trimEnd: number
  x: number
  y: number
  width: number
  height: number
  accentColor: string
  /** Optional base scale factor (e.g., 0.88 for compact 1:1 square) */
  baseScale?: number
}

/**
 * Renders synchronized lyrics into the specified canvas rectangle using the
 * selected display style, script font stack, and RTL/CJK layout rules.
 */
export function drawSyncedLyrics(params: DrawLyricsParams): void {
  const {
    ctx,
    lyrics,
    trackTime,
    trimEnd,
    x,
    y,
    width,
    height,
    accentColor,
    baseScale = 1,
  } = params

  const validLines = lyrics.lines
    .filter((l) => l.text.trim().length > 0)
    .sort((a, b) => a.time - b.time)

  if (validLines.length === 0) return

  const { profiles } = detectLyricsScripts(validLines)
  const fontFamily = buildLyricFontFamily(lyrics.fontStyle, profiles)
  const scale = lyrics.fontScale * baseScale
  const { idx, progress, beforeStart } = resolveActiveLyric(
    validLines,
    trackTime,
    trimEnd,
  )
  const centerX = x + width / 2

  ctx.save()
  ctx.beginPath()
  ctx.rect(x - 16, y, width + 32, height)
  ctx.clip()

  if (lyrics.style === 'line-focus') {
    const activeSize = Math.round(44 * scale)
    const sideSize = Math.round(31 * scale)
    const midY = y + height * 0.5

    const prevText = idx > 0 ? validLines[idx - 1].text : ''
    const currText = validLines[idx]?.text ?? ''
    const nextText = idx < validLines.length - 1 ? validLines[idx + 1].text : ''

    const currRtl = detectTextRTL(currText)
    const ease = Math.min(1, progress * 4.5)
    const slideY = beforeStart ? 0 : Math.pow(1 - ease, 3) * 22

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font = `700 ${activeSize}px ${fontFamily}`
    const currRows = wrapLyricText(ctx, currText, width * 0.96).slice(0, 3)
    const activeLineH = activeSize * 1.32
    const activeBlockH = currRows.length * activeLineH
    const sideGap = Math.min(height * 0.36, activeBlockH * 0.5 + sideSize * 1.45)

    // Previous line above
    if (prevText && midY - sideGap > y + sideSize * 0.6) {
      ctx.direction = detectTextRTL(prevText) ? 'rtl' : 'ltr'
      ctx.font = `500 ${sideSize}px ${fontFamily}`
      ctx.fillStyle = 'rgba(255, 255, 255, 0.30)'
      const prevRows = wrapLyricText(ctx, prevText, width * 0.9)
      ctx.fillText(prevRows[prevRows.length - 1], centerX, midY - sideGap + slideY * 0.45)
    }

    // Active line centered
    ctx.direction = currRtl ? 'rtl' : 'ltr'
    ctx.font = `700 ${activeSize}px ${fontFamily}`
    ctx.fillStyle = beforeStart ? 'rgba(255, 255, 255, 0.52)' : '#ffffff'
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
    ctx.shadowBlur = 22
    const startY = midY - ((currRows.length - 1) * activeLineH) / 2 + slideY
    currRows.forEach((row, i) => {
      ctx.fillText(row, centerX, startY + i * activeLineH)
    })
    ctx.shadowBlur = 0

    // Next line below
    if (nextText && midY + sideGap < y + height - sideSize * 0.6) {
      ctx.direction = detectTextRTL(nextText) ? 'rtl' : 'ltr'
      ctx.font = `500 ${sideSize}px ${fontFamily}`
      ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
      const nextRows = wrapLyricText(ctx, nextText, width * 0.9)
      ctx.fillText(nextRows[0], centerX, midY + sideGap + slideY * 0.45)
    }
  } else if (lyrics.style === 'word-reveal') {
    const activeSize = Math.round(45 * scale)
    const nextSize = Math.round(29 * scale)
    const currText = validLines[idx]?.text ?? ''
    const nextText = idx < validLines.length - 1 ? validLines[idx + 1].text : ''

    drawWordReveal(
      ctx,
      currText,
      centerX,
      y + height * (nextText ? 0.43 : 0.5),
      width * 0.95,
      activeSize,
      fontFamily,
      beforeStart ? 0 : progress,
      detectTextRTL(currText),
      accentColor,
    )

    if (nextText && height > 180) {
      ctx.direction = detectTextRTL(nextText) ? 'rtl' : 'ltr'
      ctx.font = `500 ${nextSize}px ${fontFamily}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)'
      const nextRows = wrapLyricText(ctx, nextText, width * 0.88)
      ctx.fillText(nextRows[0], centerX, y + height * 0.83)
    }
  } else if (lyrics.style === 'subtitle') {
    const fontSize = Math.round(36 * scale)
    const currText = validLines[idx]?.text ?? ''
    const rtl = detectTextRTL(currText)

    ctx.direction = rtl ? 'rtl' : 'ltr'
    ctx.font = `600 ${fontSize}px ${fontFamily}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    const rows = wrapLyricText(ctx, currText, width * 0.88).slice(0, 2)
    const lh = fontSize * 1.4
    const maxRowW = Math.max(...rows.map((r) => ctx.measureText(r).width))
    const pillW = Math.min(width, maxRowW + 64)
    const pillH = rows.length * lh + 34
    const pillX = centerX - pillW / 2
    const pillY = y + height / 2 - pillH / 2

    ctx.fillStyle = 'rgba(10, 12, 16, 0.66)'
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 26)
    ctx.fill()

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.lineWidth = 2
    ctx.stroke()

    ctx.fillStyle = beforeStart ? 'rgba(255, 255, 255, 0.65)' : '#ffffff'
    const startY = y + height / 2 - ((rows.length - 1) * lh) / 2
    rows.forEach((row, i) => {
      ctx.fillText(row, centerX, startY + i * lh)
    })
  } else {
    // 'paragraph' — smooth scrolling lyric sheet with active accent rail
    const fontSize = Math.round(32 * scale)
    const lineGap = Math.round(68 * scale)
    const focusY = y + height * 0.44
    const smoothIdx = idx + (beforeStart ? 0 : progress * 0.14)

    ctx.textBaseline = 'middle'

    for (let i = 0; i < validLines.length; i++) {
      const line = validLines[i]
      const offsetLines = i - smoothIdx
      const yPos = focusY + offsetLines * lineGap
      if (yPos < y - lineGap * 0.6 || yPos > y + height + lineGap * 0.6) {
        continue
      }

      const isCurrent = i === idx && !beforeStart
      const rtl = detectTextRTL(line.text)
      const dist = Math.abs(offsetLines)
      const alpha = isCurrent ? 1 : Math.max(0.16, 0.56 - dist * 0.13)
      const size = isCurrent ? Math.round(fontSize * 1.12) : fontSize

      ctx.direction = rtl ? 'rtl' : 'ltr'
      ctx.textAlign = rtl ? 'right' : 'left'
      ctx.font = `${isCurrent ? 700 : 500} ${size}px ${fontFamily}`

      if (isCurrent) {
        ctx.fillStyle = accentColor
        const barX = rtl ? x + width - 6 : x
        drawRoundedRectPath(ctx, barX, yPos - 18, 6, 36, 3)
        ctx.fill()
      }

      ctx.fillStyle = isCurrent ? '#ffffff' : `rgba(255, 255, 255, ${alpha})`
      const rows = wrapLyricText(ctx, line.text, width - 36)
      const anchorX = rtl ? x + width - 22 : x + 22
      ctx.fillText(rows[0], anchorX, yPos)
    }
  }

  ctx.restore()
}
