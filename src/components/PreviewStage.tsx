import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Move, Pause, Play, RotateCcw } from 'lucide-react'
import {
  createBlurredBackdrop,
  formatTime,
  renderVideoFrame,
} from '../lib/canvasRenderer'
import { computeFadeGain, computeSpectrumAtTime } from '../lib/fft'
import {
  ASPECT_PRESETS,
  type AspectRatioId,
  type LoadedAudio,
  type LoadedImage,
  type PhotoFraming,
  type ProjectConfig,
} from '../types'

interface PreviewStageProps {
  config: ProjectConfig
  audio: LoadedAudio | null
  image: LoadedImage | null
  accentColor: string
  backdropTint: string
  isPlaying: boolean
  /** Ref holding current track playback timestamp in seconds for 60fps animation */
  playbackTimeRef: React.MutableRefObject<number>
  /** Reactive display time updated periodically for UI controls */
  displayTime: number
  onTogglePlay: () => void
  onRestart: () => void
  onChangeAspect: (ratio: AspectRatioId) => void
  onChangeFraming: (framing: PhotoFraming) => void
}

export const PreviewStage: React.FC<PreviewStageProps> = ({
  config,
  audio,
  image,
  accentColor,
  backdropTint,
  isPlaying,
  playbackTimeRef,
  displayTime,
  onTogglePlay,
  onRestart,
  onChangeAspect,
  onChangeFraming,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageBoxRef = useRef<HTMLDivElement>(null)
  const barsRef = useRef<Float32Array>(new Float32Array(44))
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 })
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false)
  const [tapFeedback, setTapFeedback] = useState<'play' | 'pause' | null>(null)

  const pointerActiveRef = useRef(false)
  const movedRef = useRef(false)
  const tapTimerRef = useRef<number | null>(null)
  const dragStartRef = useRef<{
    clientX: number
    clientY: number
    offsetX: number
    offsetY: number
  }>({ clientX: 0, clientY: 0, offsetX: 0, offsetY: 0 })

  const preset = ASPECT_PRESETS[config.aspectRatio]

  // Track stage container size so the canvas smoothly adapts when mobile sheets open/expand/collapse
  useEffect(() => {
    const el = stageBoxRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return
      const { width, height } = entry.contentRect
      setStageSize((prev) =>
        Math.abs(prev.w - width) < 1 && Math.abs(prev.h - height) < 1
          ? prev
          : { w: width, h: height },
      )
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Cleanup tap feedback timer
  useEffect(() => {
    return () => {
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current)
      }
    }
  }, [])

  // Cache blurred atmospheric backdrop whenever image, aspect ratio, or tint changes
  const blurredBackdrop = useMemo(() => {
    if (!image) return null
    return createBlurredBackdrop(image.image, preset.width, preset.height, backdropTint)
  }, [image, preset.width, preset.height, backdropTint])

  // Continuous 60fps Canvas render loop
  useEffect(() => {
    let rafId = 0
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Render at crisp preview scale (max 720px wide on screen for silky 60fps performance)
    const previewScale = 0.6
    canvas.width = Math.round(preset.width * previewScale)
    canvas.height = Math.round(preset.height * previewScale)

    const draw = () => {
      const clipDuration = audio
        ? Math.max(0.5, config.trimEnd - config.trimStart)
        : 30
      const trackTime = playbackTimeRef.current
      const clipElapsed = audio
        ? Math.max(0, Math.min(clipDuration, trackTime - config.trimStart))
        : 0

      if (audio && isPlaying) {
        const fadeGain = computeFadeGain(
          clipElapsed,
          clipDuration,
          config.fadeIn,
          config.fadeOut,
        )
        computeSpectrumAtTime(audio.buffer, trackTime, 44, barsRef.current, fadeGain)
      } else if (audio) {
        // When paused, softly compute static snapshot at playhead so EQ matches exact beat
        computeSpectrumAtTime(audio.buffer, trackTime, 44, barsRef.current, 0.7)
      } else {
        // Gentle idle studio animation before audio is loaded
        const t = performance.now() * 0.0022
        for (let i = 0; i < 44; i++) {
          const wave =
            0.14 +
            0.12 * Math.sin(t + i * 0.28) +
            0.07 * Math.cos(t * 1.6 - i * 0.45)
          barsRef.current[i] = Math.max(0.06, wave)
        }
      }

      ctx.save()
      ctx.setTransform(previewScale, 0, 0, previewScale, 0, 0)
      renderVideoFrame({
        ctx,
        config,
        image: image?.image ?? null,
        blurredBackdrop,
        accentColor,
        backdropTint,
        bars: barsRef.current,
        clipElapsed,
        clipDuration,
        isPlaying: isPlaying || !audio,
      })
      ctx.restore()

      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [
    audio,
    image,
    blurredBackdrop,
    accentColor,
    backdropTint,
    config,
    isPlaying,
    preset.width,
    preset.height,
    playbackTimeRef,
  ])

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!image && !audio) return
    ;(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId)
    pointerActiveRef.current = true
    movedRef.current = false
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      offsetX: config.framing.offsetX,
      offsetY: config.framing.offsetY,
    }
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerActiveRef.current || !image || !canvasRef.current) return
    const dxPx = e.clientX - dragStartRef.current.clientX
    const dyPx = e.clientY - dragStartRef.current.clientY
    if (!movedRef.current && Math.hypot(dxPx, dyPx) > 5) {
      movedRef.current = true
      setIsDraggingPhoto(true)
    }
    if (!movedRef.current) return

    const rect = canvasRef.current.getBoundingClientRect()
    const dx = dxPx / (rect.width * 0.45)
    const dy = dyPx / (rect.height * 0.45)
    onChangeFraming({
      ...config.framing,
      offsetX: Math.max(-1, Math.min(1, dragStartRef.current.offsetX + dx)),
      offsetY: Math.max(-1, Math.min(1, dragStartRef.current.offsetY + dy)),
    })
  }

  const handleCanvasPointerUp = () => {
    if (pointerActiveRef.current && !movedRef.current && audio) {
      const nextState = isPlaying ? 'pause' : 'play'
      onTogglePlay()
      setTapFeedback(nextState)
      if (tapTimerRef.current !== null) {
        window.clearTimeout(tapTimerRef.current)
      }
      tapTimerRef.current = window.setTimeout(() => {
        setTapFeedback(null)
        tapTimerRef.current = null
      }, 450)
    }
    pointerActiveRef.current = false
    movedRef.current = false
    setIsDraggingPhoto(false)
  }

  const handleCanvasPointerCancel = () => {
    pointerActiveRef.current = false
    movedRef.current = false
    setIsDraggingPhoto(false)
  }

  // Fit canvas proportionally within stage container bounds
  const frameStyle = useMemo<React.CSSProperties>(() => {
    const aspect = preset.width / preset.height
    if (stageSize.w <= 0 || stageSize.h <= 0) {
      return {
        aspectRatio: `${preset.width} / ${preset.height}`,
        height: '100%',
        maxHeight: '100%',
        maxWidth: '100%',
      }
    }
    const availW = Math.max(80, stageSize.w - 4)
    const availH = Math.max(80, stageSize.h - 4)
    const capH =
      config.aspectRatio === '9:16'
        ? 620
        : config.aspectRatio === '4:5'
          ? 600
          : 520
    const maxH = Math.min(availH, capH)
    let frameW = availW
    let frameH = frameW / aspect
    if (frameH > maxH) {
      frameH = maxH
      frameW = frameH * aspect
    }
    if (frameW > availW) {
      frameW = availW
      frameH = frameW / aspect
    }
    return {
      width: `${Math.floor(frameW)}px`,
      height: `${Math.floor(frameH)}px`,
    }
  }, [stageSize.w, stageSize.h, preset.width, preset.height, config.aspectRatio])

  const clipDuration = audio ? Math.max(0.5, config.trimEnd - config.trimStart) : 0
  const clipElapsed = audio
    ? Math.max(0, Math.min(clipDuration, displayTime - config.trimStart))
    : 0

  const timeCurrentLabel = formatTime(
    config.timestampMode === 'track'
      ? config.trimStart + clipElapsed
      : clipElapsed,
  )
  const timeTotalLabel = formatTime(
    config.timestampMode === 'track' ? config.trimEnd : clipDuration,
  )

  const hideDragPill =
    !isDraggingPhoto && stageSize.h > 0 && stageSize.h < 220

  return (
    <div className="flex flex-col items-center justify-between gap-2 lg:gap-4 w-full h-full min-h-0">
      {/* Desktop Aspect Ratio Selector Pill */}
      <div
        className="hidden lg:inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-sm shrink-0"
        role="tablist"
        aria-label="Instagram aspect ratio"
      >
        {(Object.keys(ASPECT_PRESETS) as AspectRatioId[]).map((id) => {
          const item = ASPECT_PRESETS[id]
          const active = config.aspectRatio === id
          return (
            <button
              key={id}
              id={`aspect-btn-${id.replace(':', '-')}`}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeAspect(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                active
                  ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] shadow-sm'
                  : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)]'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`hidden sm:inline ml-1.5 font-mono-tabular text-[10px] ${
                  active ? 'opacity-70' : 'text-[var(--sf-text-muted)]'
                }`}
              >
                {item.sublabel}
              </span>
            </button>
          )
        })}
      </div>

      {/* Live Video Canvas Stage (Adapts fluidly to available stage bounds) */}
      <div
        ref={stageBoxRef}
        className="relative flex-1 min-h-0 flex items-center justify-center w-full overflow-hidden"
      >
        <div
          className="relative rounded-2xl overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.34)] ring-1 ring-black/15 bg-[#121318] transition-[width,height] duration-150 ease-out"
          style={frameStyle}
        >
          <canvas
            ref={canvasRef}
            id="live-preview-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerCancel}
            className={`w-full h-full block touch-none ${
              image
                ? isDraggingPhoto
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : audio
                  ? 'cursor-pointer'
                  : 'cursor-default'
            }`}
          />

          {/* Tap-to-Play/Pause brief feedback overlay */}
          {tapFeedback && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center shadow-lg">
                {tapFeedback === 'pause' ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </div>
            </div>
          )}

          {/* Subtle focal-point drag hint */}
          {image && !hideDragPill && (
            <div
              className={`pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[10px] lg:text-[11px] text-zinc-100 transition-opacity ${
                isDraggingPhoto ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <Move className="w-3 h-3" />
              <span>{isDraggingPhoto ? 'Repositioning photo' : 'Drag to frame'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Floating Micro-Transport Pill */}
      <div className="lg:hidden inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-[var(--sf-surface)]/95 border border-[var(--sf-border)] shadow-sm shrink-0">
        <button
          type="button"
          id="mobile-preview-play-btn"
          disabled={!audio}
          onClick={onTogglePlay}
          className={`w-6 h-6 rounded-full flex items-center justify-center transition-all ${
            audio
              ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] active:scale-95'
              : 'bg-[var(--sf-subtle)] text-[var(--sf-text-muted)] cursor-not-allowed'
          }`}
          aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
        >
          {isPlaying ? (
            <Pause className="w-3 h-3 fill-current" />
          ) : (
            <Play className="w-3 h-3 fill-current ml-0.5" />
          )}
        </button>

        <div className="text-[11px] font-mono-tabular">
          {audio ? (
            <>
              <span className="text-[var(--sf-text)] font-medium">
                {timeCurrentLabel}
              </span>
              <span className="text-[var(--sf-text-muted)] mx-1">/</span>
              <span className="text-[var(--sf-text-secondary)]">
                {timeTotalLabel}
              </span>
            </>
          ) : (
            <span className="text-[var(--sf-text-muted)] font-sans">
              Add audio or try Demo
            </span>
          )}
        </div>

        <button
          type="button"
          id="mobile-preview-restart-btn"
          disabled={!audio}
          onClick={onRestart}
          className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
            audio
              ? 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
              : 'text-[var(--sf-text-muted)] opacity-50 cursor-not-allowed'
          }`}
          aria-label="Restart from clip start"
          title="Restart clip"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>

      {/* Desktop Full Playback Transport Bar */}
      <div className="hidden lg:flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-sm w-full max-w-md justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="preview-play-btn"
            disabled={!audio}
            onClick={onTogglePlay}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
              audio
                ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] active:scale-95'
                : 'bg-[var(--sf-subtle)] text-[var(--sf-text-muted)] cursor-not-allowed'
            }`}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            id="preview-restart-btn"
            disabled={!audio}
            onClick={onRestart}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
              audio
                ? 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)]'
                : 'text-[var(--sf-text-muted)] opacity-50 cursor-not-allowed'
            }`}
            aria-label="Restart from clip start"
            title="Restart clip"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono-tabular">
          {audio ? (
            <>
              <span className="text-[var(--sf-text)] font-medium">
                {timeCurrentLabel}
              </span>
              <span className="text-[var(--sf-text-muted)]">/</span>
              <span className="text-[var(--sf-text-secondary)]">
                {timeTotalLabel}
              </span>
            </>
          ) : (
            <span className="text-[var(--sf-text-muted)] font-sans">
              Upload audio to preview
            </span>
          )}
        </div>

        <span className="text-[11px] font-mono-tabular text-[var(--sf-text-muted)]">
          {config.fps} fps
        </span>
      </div>
    </div>
  )
}
