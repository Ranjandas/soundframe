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
  const barsRef = useRef<Float32Array>(new Float32Array(44))
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false)
  const dragStartRef = useRef<{
    clientX: number
    clientY: number
    offsetX: number
    offsetY: number
  }>({ clientX: 0, clientY: 0, offsetX: 0, offsetY: 0 })

  const preset = ASPECT_PRESETS[config.aspectRatio]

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
    if (!image) return
    ;(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId)
    setIsDraggingPhoto(true)
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      offsetX: config.framing.offsetX,
      offsetY: config.framing.offsetY,
    }
  }

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDraggingPhoto || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const dx = (e.clientX - dragStartRef.current.clientX) / (rect.width * 0.45)
    const dy = (e.clientY - dragStartRef.current.clientY) / (rect.height * 0.45)
    onChangeFraming({
      ...config.framing,
      offsetX: Math.max(-1, Math.min(1, dragStartRef.current.offsetX + dx)),
      offsetY: Math.max(-1, Math.min(1, dragStartRef.current.offsetY + dy)),
    })
  }

  const handleCanvasPointerUp = () => {
    setIsDraggingPhoto(false)
  }

  const clipDuration = audio ? Math.max(0.5, config.trimEnd - config.trimStart) : 0
  const clipElapsed = audio
    ? Math.max(0, Math.min(clipDuration, displayTime - config.trimStart))
    : 0

  return (
    <div className="flex flex-col items-center justify-between gap-4 w-full">
      {/* Aspect Ratio Selector Pill */}
      <div
        className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-sm"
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

      {/* Live Video Canvas Stage */}
      <div className="relative flex items-center justify-center w-full">
        <div
          className="relative rounded-2xl overflow-hidden shadow-[0_24px_65px_rgba(0,0,0,0.34)] ring-1 ring-black/15 bg-[#121318] transition-all duration-200"
          style={{
            aspectRatio: `${preset.width} / ${preset.height}`,
            height:
              config.aspectRatio === '9:16'
                ? 'min(67vh, 600px)'
                : config.aspectRatio === '4:5'
                  ? 'min(65vh, 580px)'
                  : 'min(58vh, 500px)',
            maxWidth: '100%',
          }}
        >
          <canvas
            ref={canvasRef}
            id="live-preview-canvas"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className={`w-full h-full block touch-none ${
              image
                ? isDraggingPhoto
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
          />

          {/* Subtle focal-point drag hint on hover or while dragging */}
          {image && (
            <div
              className={`pointer-events-none absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] text-zinc-100 transition-opacity ${
                isDraggingPhoto ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <Move className="w-3 h-3" />
              <span>{isDraggingPhoto ? 'Repositioning photo' : 'Drag to frame'}</span>
            </div>
          )}
        </div>
      </div>

      {/* Live Playback Transport Bar */}
      <div className="flex items-center gap-3 px-3.5 py-2 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-sm w-full max-w-md justify-between">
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
                {formatTime(
                  config.timestampMode === 'track'
                    ? config.trimStart + clipElapsed
                    : clipElapsed,
                )}
              </span>
              <span className="text-[var(--sf-text-muted)]">/</span>
              <span className="text-[var(--sf-text-secondary)]">
                {formatTime(
                  config.timestampMode === 'track' ? config.trimEnd : clipDuration,
                )}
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
