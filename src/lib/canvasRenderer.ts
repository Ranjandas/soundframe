import { hexWithAlpha, lightenHex } from './colorExtract'
import { drawSyncedLyrics } from './lyricsRenderer'
import {
  ASPECT_PRESETS,
  type PhotoFraming,
  type ProjectConfig,
  type VisualizerStyle,
} from '../types'

export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds))
  const m = Math.floor(clamped / 60)
  const s = clamped % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

/**
 * Creates a smooth, browser-universal blurred backdrop canvas using multi-pass
 * bilinear downscaling (works identically on iOS Safari, Firefox, and Chrome without relying on ctx.filter).
 */
export function createBlurredBackdrop(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  backdropTint: string,
): HTMLCanvasElement {
  // Step 1: Draw cover-cropped image onto tiny canvas for natural Gaussian-like softness
  const tinyW = 48
  const tinyH = Math.max(48, Math.round((targetHeight / targetWidth) * tinyW))
  const tiny = document.createElement('canvas')
  tiny.width = tinyW
  tiny.height = tinyH
  const tCtx = tiny.getContext('2d')!
  tCtx.imageSmoothingEnabled = true
  tCtx.imageSmoothingQuality = 'high'
  drawCoverImage(tCtx, img, 0, 0, tinyW, tinyH, { zoom: 1.15, offsetX: 0, offsetY: 0 })

  // Step 2: Intermediate pass to soften edges even further
  const mid = document.createElement('canvas')
  mid.width = 160
  mid.height = Math.round((targetHeight / targetWidth) * 160)
  const mCtx = mid.getContext('2d')!
  mCtx.imageSmoothingEnabled = true
  mCtx.imageSmoothingQuality = 'high'
  mCtx.drawImage(tiny, 0, 0, mid.width, mid.height)

  // Step 3: Upscale to full frame canvas + subtle warm tone grading
  const out = document.createElement('canvas')
  out.width = targetWidth
  out.height = targetHeight
  const oCtx = out.getContext('2d')!
  oCtx.imageSmoothingEnabled = true
  oCtx.imageSmoothingQuality = 'high'
  oCtx.drawImage(mid, 0, 0, targetWidth, targetHeight)

  // Subtle color-harmonized atmospheric veil
  oCtx.fillStyle = hexWithAlpha(backdropTint, 0.34)
  oCtx.fillRect(0, 0, targetWidth, targetHeight)

  return out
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

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  framing: PhotoFraming,
): void {
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  if (!iw || !ih) return

  const coverScale = Math.max(dw / iw, dh / ih)
  const zoom = Math.max(1, Math.min(2.5, framing.zoom))
  const drawW = iw * coverScale * zoom
  const drawH = ih * coverScale * zoom

  const maxPanX = Math.max(0, (drawW - dw) / 2)
  const maxPanY = Math.max(0, (drawH - dh) / 2)

  const clampedX = Math.max(-1, Math.min(1, framing.offsetX))
  const clampedY = Math.max(-1, Math.min(1, framing.offsetY))

  const drawX = dx + (dw - drawW) / 2 + clampedX * maxPanX
  const drawY = dy + (dh - drawH) / 2 + clampedY * maxPanY

  ctx.drawImage(img, drawX, drawY, drawW, drawH)
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let end = text.length
  while (end > 0 && ctx.measureText(text.slice(0, end) + '…').width > maxWidth) {
    end--
  }
  return text.slice(0, Math.max(0, end)) + '…'
}

function drawEQVisualizer(
  ctx: CanvasRenderingContext2D,
  bars: Float32Array,
  style: VisualizerStyle,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
): void {
  const lightAccent = lightenHex(accent, 0.24)
  ctx.save()

  if (style === 'bars') {
    const count = Math.min(bars.length, 36)
    const gap = Math.max(6, w * 0.011)
    const barW = (w - gap * (count - 1)) / count
    const baseY = y + h

    const grad = ctx.createLinearGradient(0, baseY, 0, y)
    grad.addColorStop(0, hexWithAlpha(accent, 0.65))
    grad.addColorStop(0.55, accent)
    grad.addColorStop(1, lightAccent)

    for (let i = 0; i < count; i++) {
      const sampleIdx = Math.floor((i / count) * bars.length)
      const energy = Math.max(0.055, Math.min(1, bars[sampleIdx] ?? 0.055))
      const barH = Math.max(barW, energy * h)
      const bx = x + i * (barW + gap)
      const by = baseY - barH

      ctx.fillStyle = grad
      drawRoundedRectPath(ctx, bx, by, barW, barH, barW / 2)
      ctx.fill()

      // Subtle bright top glint on high energy hits
      if (energy > 0.35) {
        ctx.fillStyle = hexWithAlpha('#ffffff', Math.min(0.45, (energy - 0.35) * 0.65))
        drawRoundedRectPath(ctx, bx, by, barW, Math.min(barH, barW * 1.1), barW / 2)
        ctx.fill()
      }
    }

    // Subtle baseline hairline
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fillRect(x, baseY + 4, w, 2)
  } else if (style === 'mirrored') {
    const count = Math.min(bars.length, 44)
    const gap = Math.max(5, w * 0.009)
    const barW = (w - gap * (count - 1)) / count
    const midY = y + h / 2

    // Fine center axis line
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)'
    ctx.fillRect(x, midY - 1, w, 2)

    const grad = ctx.createLinearGradient(0, y, 0, y + h)
    grad.addColorStop(0, lightAccent)
    grad.addColorStop(0.5, accent)
    grad.addColorStop(1, lightAccent)
    ctx.fillStyle = grad

    for (let i = 0; i < count; i++) {
      // Symmetrical frequency mapping so low bass is rich in center and highs shimmer outward
      const distFromCenter = Math.abs(i - (count - 1) / 2) / ((count - 1) / 2)
      const sampleIdx = Math.min(
        bars.length - 1,
        Math.floor(distFromCenter * (bars.length - 1) * 0.92),
      )
      const energy = Math.max(0.06, Math.min(1, bars[sampleIdx] ?? 0.06))
      const fullH = Math.max(barW * 1.2, energy * h)
      const bx = x + i * (barW + gap)
      const by = midY - fullH / 2

      drawRoundedRectPath(ctx, bx, by, barW, fullH, barW / 2)
      ctx.fill()
    }
  } else {
    // 'pill' — chunky tactile segmented pill-wave with floating peak dots
    const count = Math.min(bars.length, 26)
    const gap = Math.max(8, w * 0.015)
    const barW = (w - gap * (count - 1)) / count
    const baseY = y + h
    const segH = Math.max(8, h * 0.115)
    const segGap = Math.max(4, h * 0.045)
    const maxSegs = Math.max(4, Math.floor(h / (segH + segGap)))

    for (let i = 0; i < count; i++) {
      const sampleIdx = Math.floor((i / count) * bars.length)
      const energy = Math.max(0.08, Math.min(1, bars[sampleIdx] ?? 0.08))
      const litSegs = Math.max(1, Math.round(energy * maxSegs))
      const bx = x + i * (barW + gap)

      for (let s = 0; s < maxSegs; s++) {
        const sy = baseY - (s + 1) * segH - s * segGap
        const isLit = s < litSegs
        if (isLit) {
          const frac = s / Math.max(1, maxSegs - 1)
          ctx.fillStyle = frac > 0.72 ? lightAccent : accent
          ctx.globalAlpha = 0.72 + frac * 0.28
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.09)'
          ctx.globalAlpha = 1
        }
        drawRoundedRectPath(ctx, bx, sy, barW, segH, segH / 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
  }

  ctx.restore()
}

function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  progress: number,
  leftLabel: string,
  rightLabel: string,
  accent: string,
  compact = false,
): void {
  const clamped = Math.max(0, Math.min(1, progress))
  const trackH = compact ? 9 : 11
  const thumbR = compact ? 11 : 13

  ctx.save()
  // Track background
  ctx.fillStyle = 'rgba(255, 255, 255, 0.20)'
  drawRoundedRectPath(ctx, x, y, w, trackH, trackH / 2)
  ctx.fill()

  // Active fill
  const fillW = Math.max(trackH, w * clamped)
  const fillGrad = ctx.createLinearGradient(x, 0, x + w, 0)
  fillGrad.addColorStop(0, accent)
  fillGrad.addColorStop(1, lightenHex(accent, 0.2))
  ctx.fillStyle = fillGrad
  drawRoundedRectPath(ctx, x, y, fillW, trackH, trackH / 2)
  ctx.fill()

  // Playhead thumb
  const thumbX = x + w * clamped
  const thumbY = y + trackH / 2
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 3
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(thumbX, thumbY, thumbR, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  // Timestamps
  const fontSize = compact ? 23 : 25
  ctx.font = `500 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
  ctx.textBaseline = 'top'

  ctx.textAlign = 'left'
  ctx.fillText(leftLabel, x, y + trackH + (compact ? 16 : 20))

  ctx.textAlign = 'right'
  ctx.fillText(rightLabel, x + w, y + trackH + (compact ? 16 : 20))

  ctx.restore()
}

function drawTransportIcons(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  width: number,
  isPlaying: boolean,
  scale = 1,
): void {
  ctx.save()

  const playRadius = 46 * scale
  const skipOffset = Math.min(width * 0.24, 178 * scale)
  const outerOffset = Math.min(width * 0.44, 340 * scale)

  // Center play/pause circle button
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = 24 * scale
  ctx.shadowOffsetY = 8 * scale
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(centerX, centerY, playRadius, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  // Pause bars (shown during active playback / exported video) or Play triangle
  ctx.fillStyle = '#111216'
  if (isPlaying) {
    const bw = 11 * scale
    const bh = 34 * scale
    const bgap = 12 * scale
    drawRoundedRectPath(ctx, centerX - bgap / 2 - bw, centerY - bh / 2, bw, bh, 4 * scale)
    ctx.fill()
    drawRoundedRectPath(ctx, centerX + bgap / 2, centerY - bh / 2, bw, bh, 4 * scale)
    ctx.fill()
  } else {
    const triW = 28 * scale
    const triH = 34 * scale
    ctx.beginPath()
    ctx.moveTo(centerX - triW * 0.38, centerY - triH / 2)
    ctx.lineTo(centerX + triW * 0.62, centerY)
    ctx.lineTo(centerX - triW * 0.38, centerY + triH / 2)
    ctx.closePath()
    ctx.fill()
  }

  // Previous Track icon (left)
  const drawSkip = (cx: number, dir: -1 | 1) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.90)'
    const s = 21 * scale
    // Bar
    const barW = 5.5 * scale
    const barH = s * 1.65
    drawRoundedRectPath(
      ctx,
      dir === -1 ? cx - s * 0.95 : cx + s * 0.95 - barW,
      centerY - barH / 2,
      barW,
      barH,
      2.5 * scale,
    )
    ctx.fill()
    // Triangle
    ctx.beginPath()
    if (dir === -1) {
      ctx.moveTo(cx - s * 0.55, centerY)
      ctx.lineTo(cx + s * 0.85, centerY - s * 0.82)
      ctx.lineTo(cx + s * 0.85, centerY + s * 0.82)
    } else {
      ctx.moveTo(cx + s * 0.55, centerY)
      ctx.lineTo(cx - s * 0.85, centerY - s * 0.82)
      ctx.lineTo(cx - s * 0.85, centerY + s * 0.82)
    }
    ctx.closePath()
    ctx.fill()
  }

  drawSkip(centerX - skipOffset, -1)
  drawSkip(centerX + skipOffset, 1)

  // Subtle Shuffle (far left) & Repeat (far right) icons
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)'
  ctx.lineWidth = 4.2 * scale
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  // Shuffle icon
  const shX = centerX - outerOffset
  const shW = 19 * scale
  const shH = 13 * scale
  ctx.beginPath()
  ctx.moveTo(shX - shW, centerY - shH)
  ctx.bezierCurveTo(shX - shW * 0.2, centerY - shH, shX + shW * 0.2, centerY + shH, shX + shW, centerY + shH)
  ctx.moveTo(shX - shW, centerY + shH)
  ctx.bezierCurveTo(shX - shW * 0.2, centerY + shH, shX + shW * 0.2, centerY - shH, shX + shW, centerY - shH)
  ctx.stroke()

  // Repeat icon
  const rpX = centerX + outerOffset
  const rpW = 20 * scale
  const rpH = 12 * scale
  ctx.beginPath()
  drawRoundedRectPath(ctx, rpX - rpW, centerY - rpH, rpW * 2, rpH * 2, 8 * scale)
  ctx.stroke()

  ctx.restore()
}

function drawPlaceholderArtwork(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
): void {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h)
  grad.addColorStop(0, '#20232b')
  grad.addColorStop(1, '#121318')
  ctx.fillStyle = grad
  ctx.fillRect(x, y, w, h)

  // Subtle concentric vinyl grooves
  const cx = x + w / 2
  const cy = y + h / 2
  const maxR = Math.min(w, h) * 0.36
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'
  ctx.lineWidth = 2
  for (let r = maxR * 0.35; r <= maxR; r += maxR * 0.16) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Center accent disc
  ctx.fillStyle = hexWithAlpha(accent, 0.22)
  ctx.beginPath()
  ctx.arc(cx, cy, maxR * 0.28, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('Drop a photo to begin', cx, cy + maxR + 54)
}

export interface FrameRenderParams {
  ctx: CanvasRenderingContext2D
  config: ProjectConfig
  image: HTMLImageElement | null
  blurredBackdrop: HTMLCanvasElement | null
  accentColor: string
  backdropTint: string
  bars: Float32Array
  /** Current playback time relative to clip start [0..clipDuration] */
  clipElapsed: number
  /** Total clip duration in seconds */
  clipDuration: number
  /** Whether playback is active (always true during video export) */
  isPlaying: boolean
}

/**
 * Renders one full Instagram-resolution video frame into ctx.
 * ctx must be sized or scaled to the target preset's logical dimensions (e.g., 1080×1350).
 */
export function renderVideoFrame(params: FrameRenderParams): void {
  const {
    ctx,
    config,
    image,
    blurredBackdrop,
    accentColor,
    backdropTint,
    bars,
    clipElapsed,
    clipDuration,
    isPlaying,
  } = params

  const preset = ASPECT_PRESETS[config.aspectRatio]
  const W = preset.width
  const H = preset.height

  const safeDur = Math.max(0.01, clipDuration)
  const progress = Math.max(0, Math.min(1, clipElapsed / safeDur))

  const leftTimeSec =
    config.timestampMode === 'track' ? config.trimStart + clipElapsed : clipElapsed
  const rightTimeSec =
    config.timestampMode === 'track' ? config.trimEnd : clipDuration
  const leftLabel = formatTime(leftTimeSec)
  const rightLabel = formatTime(rightTimeSec)

  const trackTime = config.trimStart + clipElapsed
  const lyricsActive =
    config.lyrics.enabled &&
    config.lyrics.lines.some((l) => l.text.trim().length > 0)

  const templateArgs: InternalTemplateArgs = {
    ctx,
    W,
    H,
    config,
    image,
    blurredBackdrop,
    accentColor,
    backdropTint,
    bars,
    progress,
    trackTime,
    lyricsActive,
    leftLabel,
    rightLabel,
    isPlaying,
  }

  ctx.save()
  ctx.clearRect(0, 0, W, H)

  if (config.template === 'streaming') {
    renderStreamingTemplate(templateArgs)
  } else if (config.template === 'lyrics-hero') {
    renderLyricsHeroTemplate(templateArgs)
  } else if (config.template === 'glass-cover') {
    renderGlassDockTemplate(templateArgs, true)
  } else {
    renderGlassDockTemplate(templateArgs, false)
  }

  ctx.restore()
}

interface InternalTemplateArgs {
  ctx: CanvasRenderingContext2D
  W: number
  H: number
  config: ProjectConfig
  image: HTMLImageElement | null
  blurredBackdrop: HTMLCanvasElement | null
  accentColor: string
  backdropTint: string
  bars: Float32Array
  progress: number
  trackTime: number
  lyricsActive: boolean
  leftLabel: string
  rightLabel: string
  isPlaying: boolean
}

function renderStreamingTemplate(args: InternalTemplateArgs): void {
  const {
    ctx,
    W,
    H,
    config,
    image,
    blurredBackdrop,
    accentColor,
    backdropTint,
    bars,
    progress,
    trackTime,
    lyricsActive,
    leftLabel,
    rightLabel,
    isPlaying,
  } = args

  // 1. Atmospheric blurred backdrop
  if (blurredBackdrop) {
    ctx.drawImage(blurredBackdrop, 0, 0, W, H)
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H)
    bgGrad.addColorStop(0, '#1b1d24')
    bgGrad.addColorStop(1, '#0c0d11')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, W, H)
  }

  // Editorial vignette & vertical contrast scrim for crisp player UI
  const scrim = ctx.createLinearGradient(0, 0, 0, H)
  scrim.addColorStop(0, hexWithAlpha(backdropTint, 0.32))
  scrim.addColorStop(0.45, 'rgba(10, 11, 15, 0.48)')
  scrim.addColorStop(1, 'rgba(8, 9, 13, 0.84)')
  ctx.fillStyle = scrim
  ctx.fillRect(0, 0, W, H)

  // Responsive layout metrics per Instagram aspect ratio
  const isSquare = config.aspectRatio === '1:1'
  const isReels = config.aspectRatio === '9:16'
  const hasText = config.showTrackText

  const sidePad = isSquare ? 96 : 96
  const contentW = W - sidePad * 2

  if (lyricsActive) {
    // Lyrics-aware compact artwork + dedicated synced lyrics stage + EQ + progress bar
    let artSize: number
    let artY: number
    let textY: number
    let lyricsY: number
    let lyricsH: number
    let eqY: number
    let eqH: number
    let progY: number

    if (isSquare) {
      artSize = hasText ? 310 : 350
      artY = 52
      textY = artY + artSize + 22
      lyricsY = hasText ? textY + 90 : artY + artSize + 28
      eqH = 66
      progY = H - 116
      eqY = progY - eqH - 28
      lyricsH = Math.max(180, eqY - lyricsY - 20)
    } else if (isReels) {
      // Respect Instagram Reels top/bottom UI safe zones
      artSize = hasText ? 460 : 510
      artY = 215
      textY = artY + artSize + 36
      lyricsY = hasText ? textY + 114 : artY + artSize + 44
      eqH = 92
      progY = H - 300
      eqY = progY - eqH - 42
      lyricsH = Math.max(320, eqY - lyricsY - 34)
    } else {
      // 4:5 Feed (1080×1350)
      artSize = hasText ? 410 : 456
      artY = 74
      textY = artY + artSize + 30
      lyricsY = hasText ? textY + 100 : artY + artSize + 36
      eqH = 76
      progY = H - 140
      eqY = progY - eqH - 34
      lyricsH = Math.max(240, eqY - lyricsY - 26)
    }

    const artX = (W - artSize) / 2
    const artRadius = isSquare ? 26 : 32

    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.56)'
    ctx.shadowBlur = 60
    ctx.shadowOffsetY = 24
    ctx.fillStyle = '#14161b'
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
    ctx.fill()
    ctx.restore()

    ctx.save()
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
    ctx.clip()
    if (image) {
      drawCoverImage(ctx, image, artX, artY, artSize, artSize, config.framing)
    } else {
      drawPlaceholderArtwork(ctx, artX, artY, artSize, artSize, accentColor)
    }
    ctx.restore()

    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.lineWidth = 2
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
    ctx.stroke()
    ctx.restore()

    if (hasText) {
      const titleStr = config.title.trim() || 'Untitled Track'
      const artistStr = config.artist.trim() || 'Unknown Artist'
      const titleSize = isSquare ? 34 : isReels ? 42 : 38
      const artistSize = isSquare ? 24 : isReels ? 28 : 26

      ctx.save()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'top'
      ctx.font = `700 ${titleSize}px "Plus Jakarta Sans", -apple-system, sans-serif`
      ctx.fillStyle = '#ffffff'
      ctx.fillText(truncateText(ctx, titleStr, contentW), W / 2, textY)

      ctx.font = `500 ${artistSize}px "Plus Jakarta Sans", -apple-system, sans-serif`
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)'
      ctx.fillText(
        truncateText(ctx, artistStr, contentW),
        W / 2,
        textY + titleSize + 8,
      )
      ctx.restore()
    }

    drawSyncedLyrics({
      ctx,
      lyrics: config.lyrics,
      trackTime,
      trimEnd: config.trimEnd,
      x: sidePad - 12,
      y: lyricsY,
      width: contentW + 24,
      height: lyricsH,
      accentColor,
      baseScale: isSquare ? 0.84 : isReels ? 1.02 : 0.94,
    })

    drawEQVisualizer(ctx, bars, config.visualizerStyle, sidePad, eqY, contentW, eqH, accentColor)
    drawProgressBar(ctx, sidePad, progY, contentW, progress, leftLabel, rightLabel, accentColor, true)
    return
  }

  // Standard (no-lyrics) layout
  const stdSidePad = isSquare ? 110 : 104
  const stdContentW = W - stdSidePad * 2

  let artSize: number
  let artY: number
  let textY: number
  let eqY: number
  let eqH: number
  let progY: number
  let controlsY: number

  if (isSquare) {
    artSize = hasText ? 464 : 524
    artY = hasText ? 68 : 74
    textY = artY + artSize + 36
    eqH = 82
    eqY = hasText ? textY + 104 : artY + artSize + 44
    progY = eqY + eqH + 34
    controlsY = progY + 114
  } else if (isReels) {
    // Respect Instagram Reels top/bottom UI safe zones
    artSize = hasText ? 740 : 780
    artY = hasText ? 250 : 285
    textY = artY + artSize + 64
    eqH = 128
    eqY = hasText ? textY + 132 : artY + artSize + 78
    progY = eqY + eqH + 56
    controlsY = progY + 148
  } else {
    // 4:5 Feed (1080×1350) — default hero ratio
    artSize = hasText ? 630 : 694
    artY = hasText ? 92 : 104
    textY = artY + artSize + 44
    eqH = 104
    eqY = hasText ? textY + 112 : artY + artSize + 52
    progY = eqY + eqH + 40
    controlsY = progY + 122
  }

  const artX = (W - artSize) / 2
  const artRadius = isSquare ? 30 : 38

  // 2. Centered Album Artwork with soft studio elevation shadow
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.56)'
  ctx.shadowBlur = 72
  ctx.shadowOffsetY = 28
  ctx.fillStyle = '#14161b'
  drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
  ctx.fill()
  ctx.restore()

  ctx.save()
  drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
  ctx.clip()
  if (image) {
    drawCoverImage(ctx, image, artX, artY, artSize, artSize, config.framing)
  } else {
    drawPlaceholderArtwork(ctx, artX, artY, artSize, artSize, accentColor)
  }
  ctx.restore()

  // Crisp subtle glass edge highlight around album cover
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
  ctx.lineWidth = 2
  drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
  ctx.stroke()
  ctx.restore()

  // 3. Optional Song Title & Artist metadata
  if (hasText) {
    const titleStr = config.title.trim() || 'Untitled Track'
    const artistStr = config.artist.trim() || 'Unknown Artist'

    ctx.save()
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'

    const titleFontSize = isSquare ? 38 : isReels ? 48 : 44
    const artistFontSize = isSquare ? 26 : isReels ? 32 : 29

    ctx.font = `700 ${titleFontSize}px "Plus Jakarta Sans", -apple-system, sans-serif`
    ctx.fillStyle = '#ffffff'
    ctx.fillText(truncateText(ctx, titleStr, stdContentW - 84), stdSidePad, textY)

    ctx.font = `500 ${artistFontSize}px "Plus Jakarta Sans", -apple-system, sans-serif`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)'
    ctx.fillText(
      truncateText(ctx, artistStr, stdContentW - 84),
      stdSidePad,
      textY + titleFontSize + 10,
    )

    // Subtle live audio indicator pill on the right
    const badgeX = W - stdSidePad - 52
    const badgeY = textY + 12
    ctx.fillStyle = hexWithAlpha(accentColor, 0.18)
    drawRoundedRectPath(ctx, badgeX, badgeY, 52, 52, 26)
    ctx.fill()
    ctx.strokeStyle = hexWithAlpha(accentColor, 0.42)
    ctx.lineWidth = 1.5
    ctx.stroke()

    // 3 tiny animated equalizer dots inside badge
    const b0 = 10 + (bars[2] ?? 0.2) * 16
    const b1 = 12 + (bars[8] ?? 0.4) * 18
    const b2 = 10 + (bars[16] ?? 0.2) * 16
    ctx.fillStyle = accentColor
    drawRoundedRectPath(ctx, badgeX + 14, badgeY + 26 - b0 / 2, 5, b0, 2.5)
    ctx.fill()
    drawRoundedRectPath(ctx, badgeX + 23.5, badgeY + 26 - b1 / 2, 5, b1, 2.5)
    ctx.fill()
    drawRoundedRectPath(ctx, badgeX + 33, badgeY + 26 - b2 / 2, 5, b2, 2.5)
    ctx.fill()

    ctx.restore()
  }

  // 4. Audio-Reactive EQ Visualizer
  drawEQVisualizer(ctx, bars, config.visualizerStyle, stdSidePad, eqY, stdContentW, eqH, accentColor)

  // 5. Progress Bar + Timestamps
  drawProgressBar(ctx, stdSidePad, progY, stdContentW, progress, leftLabel, rightLabel, accentColor, isSquare)

  // 6. Transport Controls
  drawTransportIcons(ctx, W / 2, controlsY, stdContentW, isPlaying, isSquare ? 0.88 : 1.0)
}

function renderLyricsHeroTemplate(args: InternalTemplateArgs): void {
  const {
    ctx,
    W,
    H,
    config,
    image,
    blurredBackdrop,
    accentColor,
    backdropTint,
    bars,
    progress,
    trackTime,
    lyricsActive,
    leftLabel,
    rightLabel,
  } = args

  // 1. Deep atmospheric blurred backdrop
  if (blurredBackdrop) {
    ctx.drawImage(blurredBackdrop, 0, 0, W, H)
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H)
    bgGrad.addColorStop(0, '#1b1d24')
    bgGrad.addColorStop(1, '#0c0d11')
    ctx.fillStyle = bgGrad
    ctx.fillRect(0, 0, W, H)
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, H)
  scrim.addColorStop(0, hexWithAlpha(backdropTint, 0.45))
  scrim.addColorStop(0.5, 'rgba(10, 11, 16, 0.56)')
  scrim.addColorStop(1, 'rgba(8, 9, 13, 0.88)')
  ctx.fillStyle = scrim
  ctx.fillRect(0, 0, W, H)

  const isSquare = config.aspectRatio === '1:1'
  const isReels = config.aspectRatio === '9:16'
  const sidePad = 84
  const contentW = W - sidePad * 2

  const topY = isReels ? 210 : isSquare ? 64 : 78
  const thumbSize = isSquare ? 104 : 118
  const thumbRadius = 22

  // 2. Compact Mini-Cover + Track Metadata Header
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 12
  ctx.fillStyle = '#14161b'
  drawRoundedRectPath(ctx, sidePad, topY, thumbSize, thumbSize, thumbRadius)
  ctx.fill()
  ctx.restore()

  ctx.save()
  drawRoundedRectPath(ctx, sidePad, topY, thumbSize, thumbSize, thumbRadius)
  ctx.clip()
  if (image) {
    drawCoverImage(ctx, image, sidePad, topY, thumbSize, thumbSize, config.framing)
  } else {
    drawPlaceholderArtwork(ctx, sidePad, topY, thumbSize, thumbSize, accentColor)
  }
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
  ctx.lineWidth = 2
  drawRoundedRectPath(ctx, sidePad, topY, thumbSize, thumbSize, thumbRadius)
  ctx.stroke()
  ctx.restore()

  if (config.showTrackText) {
    const titleStr = config.title.trim() || 'Untitled Track'
    const artistStr = config.artist.trim() || 'Unknown Artist'
    const textX = sidePad + thumbSize + 28
    const maxTextW = contentW - thumbSize - 104

    ctx.save()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.font = `700 ${isSquare ? 36 : 40}px "Plus Jakarta Sans", -apple-system, sans-serif`
    ctx.fillStyle = '#ffffff'
    ctx.fillText(truncateText(ctx, titleStr, maxTextW), textX, topY + 14)

    ctx.font = `500 ${isSquare ? 25 : 27}px "Plus Jakarta Sans", -apple-system, sans-serif`
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)'
    ctx.fillText(truncateText(ctx, artistStr, maxTextW), textX, topY + (isSquare ? 60 : 66))
    ctx.restore()
  }

  // Subtle live audio equalizer badge on right of header
  const badgeX = W - sidePad - 52
  const badgeY = topY + (thumbSize - 52) / 2
  ctx.save()
  ctx.fillStyle = hexWithAlpha(accentColor, 0.18)
  drawRoundedRectPath(ctx, badgeX, badgeY, 52, 52, 26)
  ctx.fill()
  ctx.strokeStyle = hexWithAlpha(accentColor, 0.42)
  ctx.lineWidth = 1.5
  ctx.stroke()

  const b0 = 10 + (bars[2] ?? 0.2) * 16
  const b1 = 12 + (bars[8] ?? 0.4) * 18
  const b2 = 10 + (bars[16] ?? 0.2) * 16
  ctx.fillStyle = accentColor
  drawRoundedRectPath(ctx, badgeX + 14, badgeY + 26 - b0 / 2, 5, b0, 2.5)
  ctx.fill()
  drawRoundedRectPath(ctx, badgeX + 23.5, badgeY + 26 - b1 / 2, 5, b1, 2.5)
  ctx.fill()
  drawRoundedRectPath(ctx, badgeX + 33, badgeY + 26 - b2 / 2, 5, b2, 2.5)
  ctx.fill()
  ctx.restore()

  // 3. Footer EQ + Progress Bar metrics
  const eqH = isSquare ? 72 : isReels ? 96 : 84
  const bottomSafe = isReels ? 260 : isSquare ? 64 : 84
  const progY = H - bottomSafe - 62
  const eqY = progY - eqH - 36

  // 4. Centerpiece Synced Lyrics Stage
  const lyricsY = topY + thumbSize + 36
  const lyricsH = Math.max(260, eqY - lyricsY - 36)

  if (lyricsActive) {
    drawSyncedLyrics({
      ctx,
      lyrics: config.lyrics,
      trackTime,
      trimEnd: config.trimEnd,
      x: sidePad - 6,
      y: lyricsY,
      width: contentW + 12,
      height: lyricsH,
      accentColor,
      baseScale: isSquare ? 1.0 : isReels ? 1.18 : 1.12,
    })
  } else {
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '600 32px "Plus Jakarta Sans", -apple-system, sans-serif'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)'
    ctx.fillText('Enable Synced Lyrics to display here', W / 2, lyricsY + lyricsH / 2)
    ctx.restore()
  }

  drawEQVisualizer(ctx, bars, config.visualizerStyle, sidePad, eqY, contentW, eqH, accentColor)
  drawProgressBar(ctx, sidePad, progY, contentW, progress, leftLabel, rightLabel, accentColor, true)
}

function renderGlassDockTemplate(
  args: InternalTemplateArgs,
  coverAndBlur = false,
): void {
  const {
    ctx,
    W,
    H,
    config,
    image,
    blurredBackdrop,
    accentColor,
    backdropTint,
    bars,
    progress,
    trackTime,
    lyricsActive,
    leftLabel,
    rightLabel,
    isPlaying,
  } = args

  const isSquare = config.aspectRatio === '1:1'
  const isReels = config.aspectRatio === '9:16'
  const hasText = config.showTrackText

  // 1. Background layer (blurred atmospheric backdrop for Glass Cover, or full-bleed photo for Glass Dock)
  if (coverAndBlur) {
    if (blurredBackdrop) {
      ctx.drawImage(blurredBackdrop, 0, 0, W, H)
    } else {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H)
      bgGrad.addColorStop(0, '#1b1d24')
      bgGrad.addColorStop(1, '#0c0d11')
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, W, H)
    }

    const scrim = ctx.createLinearGradient(0, 0, 0, H)
    scrim.addColorStop(0, hexWithAlpha(backdropTint, 0.34))
    scrim.addColorStop(0.5, 'rgba(10, 11, 16, 0.48)')
    scrim.addColorStop(1, 'rgba(8, 9, 13, 0.80)')
    ctx.fillStyle = scrim
    ctx.fillRect(0, 0, W, H)
  } else {
    if (image) {
      drawCoverImage(ctx, image, 0, 0, W, H, config.framing)
    } else {
      drawPlaceholderArtwork(ctx, 0, 0, W, H, accentColor)
    }

    // Gentle bottom gradient scrim for ground & depth (slightly taller when lyrics float above dock)
    const scrimStart = lyricsActive ? H * 0.24 : H * 0.45
    const bottomScrim = ctx.createLinearGradient(0, scrimStart, 0, H)
    bottomScrim.addColorStop(0, 'rgba(8, 9, 13, 0)')
    if (lyricsActive) {
      bottomScrim.addColorStop(0.55, 'rgba(8, 9, 13, 0.42)')
    }
    bottomScrim.addColorStop(1, 'rgba(8, 9, 13, 0.72)')
    ctx.fillStyle = bottomScrim
    ctx.fillRect(0, scrimStart, W, H - scrimStart)
  }

  // 2. Floating Frosted-Glass Player Dock metrics
  const dockMarginX = 60
  const dockW = W - dockMarginX * 2
  const dockPadX = 48
  const dockPadY = 40
  const innerW = dockW - dockPadX * 2

  const eqH = isSquare ? 78 : 92
  const headerH = hasText ? 94 : 0
  const progSectionH = 68
  const controlsH = hasText ? 0 : 88

  const dockH =
    dockPadY * 2 +
    headerH +
    (hasText ? 26 : 0) +
    eqH +
    32 +
    progSectionH +
    (hasText ? 0 : 28 + controlsH)

  const bottomSafe = isReels ? 240 : isSquare ? 54 : 62
  const dockX = dockMarginX
  const dockY = H - bottomSafe - dockH
  const dockRadius = 42

  // 2a. Centered Framed Album Cover + Optional Lyrics for Glass Cover
  if (coverAndBlur) {
    const topSafe = isReels ? 210 : isSquare ? 42 : 60
    const availH = Math.max(240, dockY - topSafe - 26)

    let artSize: number
    let artY: number
    if (lyricsActive) {
      artSize = isSquare ? 280 : isReels ? 470 : 388
      artY = topSafe
    } else {
      const maxArt = isSquare ? 500 : isReels ? 760 : 650
      artSize = Math.min(maxArt, Math.round(availH * 0.84))
      artY = topSafe + Math.round((availH - artSize) / 2)
    }

    const artX = (W - artSize) / 2
    const artRadius = isSquare ? 28 : 36

    // Cover elevation shadow
    ctx.save()
    ctx.shadowColor = 'rgba(0, 0, 0, 0.56)'
    ctx.shadowBlur = 64
    ctx.shadowOffsetY = 24
    ctx.fillStyle = '#14161b'
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
    ctx.fill()
    ctx.restore()

    ctx.save()
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
    ctx.clip()
    if (image) {
      drawCoverImage(ctx, image, artX, artY, artSize, artSize, config.framing)
    } else {
      drawPlaceholderArtwork(ctx, artX, artY, artSize, artSize, accentColor)
    }
    ctx.restore()

    // Crisp rim highlight
    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.17)'
    ctx.lineWidth = 2
    drawRoundedRectPath(ctx, artX, artY, artSize, artSize, artRadius)
    ctx.stroke()
    ctx.restore()

    if (lyricsActive) {
      const lyricsY = artY + artSize + (isSquare ? 18 : 26)
      const lyricsH = Math.max(180, dockY - lyricsY - (isSquare ? 18 : 24))
      drawSyncedLyrics({
        ctx,
        lyrics: config.lyrics,
        trackTime,
        trimEnd: config.trimEnd,
        x: 76,
        y: lyricsY,
        width: W - 152,
        height: lyricsH,
        accentColor,
        baseScale: isSquare ? 0.82 : isReels ? 1.0 : 0.92,
      })
    }
  } else if (lyricsActive) {
    // 2b. Floating Synced Lyrics cleanly above the glass dock (Full-Bleed Glass Dock)
    const lyricsH = isSquare ? 260 : isReels ? 420 : 320
    const lyricsY = Math.max(isReels ? 220 : 60, dockY - lyricsH - 30)
    drawSyncedLyrics({
      ctx,
      lyrics: config.lyrics,
      trackTime,
      trimEnd: config.trimEnd,
      x: 72,
      y: lyricsY,
      width: W - 144,
      height: lyricsH,
      accentColor,
      baseScale: isSquare ? 0.88 : 0.96,
    })
  }

  // Dock elevation shadow
  ctx.save()
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)'
  ctx.shadowBlur = 54
  ctx.shadowOffsetY = 20
  ctx.fillStyle = 'rgba(14, 16, 22, 0.65)'
  drawRoundedRectPath(ctx, dockX, dockY, dockW, dockH, dockRadius)
  ctx.fill()
  ctx.restore()

  // Genuine frosted-glass backdrop clipped inside dock
  ctx.save()
  drawRoundedRectPath(ctx, dockX, dockY, dockW, dockH, dockRadius)
  ctx.clip()

  if (blurredBackdrop) {
    ctx.drawImage(blurredBackdrop, 0, 0, W, H)
  }

  // Translucent dark glass tint
  ctx.fillStyle = 'rgba(12, 14, 19, 0.58)'
  ctx.fillRect(dockX, dockY, dockW, dockH)

  // Subtle top specular glass sheen
  const sheen = ctx.createLinearGradient(0, dockY, 0, dockY + dockH * 0.55)
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.11)')
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = sheen
  ctx.fillRect(dockX, dockY, dockW, dockH * 0.55)
  ctx.restore()

  // Crisp glass rim border
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.19)'
  ctx.lineWidth = 2
  drawRoundedRectPath(ctx, dockX, dockY, dockW, dockH, dockRadius)
  ctx.stroke()
  ctx.restore()

  // Dock inner content
  let cursorY = dockY + dockPadY
  const innerX = dockX + dockPadX

  if (hasText) {
    const titleStr = config.title.trim() || 'Untitled Track'
    const artistStr = config.artist.trim() || 'Unknown Artist'

    ctx.save()
    ctx.textBaseline = 'top'
    ctx.textAlign = 'left'

    ctx.font = '700 40px "Plus Jakarta Sans", -apple-system, sans-serif'
    ctx.fillStyle = '#ffffff'
    ctx.fillText(truncateText(ctx, titleStr, innerW - 110), innerX, cursorY)

    ctx.font = '500 27px "Plus Jakarta Sans", -apple-system, sans-serif'
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.fillText(truncateText(ctx, artistStr, innerW - 110), innerX, cursorY + 50)

    // Sleek circular play/pause button on top-right of glass dock
    const btnR = 38
    const btnCx = innerX + innerW - btnR
    const btnCy = cursorY + 42
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(btnCx, btnCy, btnR, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#111216'
    if (isPlaying) {
      drawRoundedRectPath(ctx, btnCx - 13, btnCy - 14, 9, 28, 3.5)
      ctx.fill()
      drawRoundedRectPath(ctx, btnCx + 4, btnCy - 14, 9, 28, 3.5)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.moveTo(btnCx - 8, btnCy - 14)
      ctx.lineTo(btnCx + 15, btnCy)
      ctx.lineTo(btnCx - 8, btnCy + 14)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()

    cursorY += headerH + 26
  }

  // EQ Visualizer inside glass dock
  drawEQVisualizer(ctx, bars, config.visualizerStyle, innerX, cursorY, innerW, eqH, accentColor)
  cursorY += eqH + 32

  // Progress bar + timestamps
  drawProgressBar(ctx, innerX, cursorY, innerW, progress, leftLabel, rightLabel, accentColor, true)
  cursorY += progSectionH

  // If text is hidden, render clean compact transport row underneath for classic player silhouette
  if (!hasText) {
    drawTransportIcons(ctx, W / 2, cursorY + 28 + controlsH / 2, innerW, isPlaying, 0.82)
  }
}
