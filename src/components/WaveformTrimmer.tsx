import React, { useRef, useState } from 'react'
import { formatTime } from '../lib/canvasRenderer'
import type { LoadedAudio } from '../types'

interface WaveformTrimmerProps {
  audio: LoadedAudio
  trimStart: number
  trimEnd: number
  fadeIn: number
  fadeOut: number
  currentTime: number
  accentColor: string
  lyricTimestamps?: number[]
  compact?: boolean
  onChangeTrim: (start: number, end: number) => void
  onChangeFade: (fadeIn: number, fadeOut: number) => void
  onSeek: (trackTime: number) => void
}

const MIN_CLIP_SEC = 2
const FADE_OPTIONS = [0, 1, 2, 3] as const

export const WaveformTrimmer: React.FC<WaveformTrimmerProps> = ({
  audio,
  trimStart,
  trimEnd,
  fadeIn,
  fadeOut,
  currentTime,
  accentColor,
  lyricTimestamps = [],
  compact = false,
  onChangeTrim,
  onChangeFade,
  onSeek,
}) => {
  const idPrefix = compact ? 'mobile-' : ''
  const trackRef = useRef<HTMLDivElement>(null)
  const [dragMode, setDragMode] = useState<'start' | 'end' | 'window' | null>(null)
  const dragOriginRef = useRef<{
    clientX: number
    initStart: number
    initEnd: number
  }>({ clientX: 0, initStart: 0, initEnd: 0 })

  const dur = Math.max(0.1, audio.duration)
  const startPct = (trimStart / dur) * 100
  const endPct = (trimEnd / dur) * 100
  const clipDuration = Math.max(0, trimEnd - trimStart)
  const playheadPct = Math.max(0, Math.min(100, (currentTime / dur) * 100))

  const clientXToTime = (clientX: number): number => {
    const el = trackRef.current
    if (!el) return 0
    const rect = el.getBoundingClientRect()
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return frac * dur
  }

  const handlePointerDown = (
    e: React.PointerEvent,
    mode: 'start' | 'end' | 'window',
  ) => {
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setDragMode(mode)
    dragOriginRef.current = {
      clientX: e.clientX,
      initStart: trimStart,
      initEnd: trimEnd,
    }
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragMode || !trackRef.current) return
    const rect = trackRef.current.getBoundingClientRect()
    const deltaSec = ((e.clientX - dragOriginRef.current.clientX) / rect.width) * dur
    const { initStart, initEnd } = dragOriginRef.current

    const minSpan = Math.min(MIN_CLIP_SEC, dur)
    if (dragMode === 'start') {
      const nextStart = Math.max(0, Math.min(initEnd - minSpan, initStart + deltaSec))
      onChangeTrim(nextStart, trimEnd)
    } else if (dragMode === 'end') {
      const nextEnd = Math.min(dur, Math.max(initStart + minSpan, initEnd + deltaSec))
      onChangeTrim(trimStart, nextEnd)
    } else if (dragMode === 'window') {
      const span = initEnd - initStart
      const nextStart = Math.max(0, Math.min(dur - span, initStart + deltaSec))
      onChangeTrim(nextStart, nextStart + span)
    }
  }

  const handlePointerUp = () => {
    setDragMode(null)
  }

  const handleTrackClick = (e: React.MouseEvent) => {
    if (dragMode) return
    const t = clientXToTime(e.clientX)
    const clamped = Math.max(trimStart, Math.min(trimEnd, t))
    onSeek(clamped)
  }

  const applyDurationPreset = (presetSec: number | 'full') => {
    if (presetSec === 'full') {
      onChangeTrim(0, dur)
      onSeek(0)
      return
    }
    const targetSpan = Math.min(dur, presetSec)
    const nextStart = Math.min(trimStart, Math.max(0, dur - targetSpan))
    const nextEnd = Math.min(dur, nextStart + targetSpan)
    onChangeTrim(nextStart, nextEnd)
    if (currentTime < nextStart || currentTime > nextEnd) {
      onSeek(nextStart)
    }
  }

  const cycleFadeValue = (current: number): number => {
    const idx = FADE_OPTIONS.indexOf(current as (typeof FADE_OPTIONS)[number])
    return FADE_OPTIONS[(idx + 1) % FADE_OPTIONS.length]
  }

  const fadeInPct = clipDuration > 0 ? Math.min(45, (fadeIn / clipDuration) * 100) : 0
  const fadeOutPct = clipDuration > 0 ? Math.min(45, (fadeOut / clipDuration) * 100) : 0

  return (
    <div className="space-y-3">
      {/* Header row with clip length & range timestamps */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono-tabular text-[var(--sf-text)] font-medium">
            {formatTime(trimStart)} – {formatTime(trimEnd)}
          </span>
          <span className="text-[var(--sf-text-muted)]">·</span>
          <span className="font-mono-tabular text-[var(--sf-text-secondary)]">
            {clipDuration.toFixed(1)}s clip
          </span>
        </div>
        <span className="font-mono-tabular text-[var(--sf-text-muted)]">
          Total {formatTime(dur)}
        </span>
      </div>

      {/* Interactive Waveform Canvas Strip */}
      <div
        ref={trackRef}
        id={`${idPrefix}waveform-trimmer`}
        onClick={handleTrackClick}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative ${
          compact ? 'h-16' : 'h-20'
        } w-full select-none touch-none rounded-xl bg-[var(--sf-waveform-bg)] border border-[var(--sf-border)] overflow-hidden cursor-pointer`}
      >
        {/* Waveform peak bars */}
        <div className="absolute inset-0 flex items-center gap-[2px] px-1.5 py-2.5 pointer-events-none">
          {audio.peaks.map((peak, i) => {
            const barPct = ((i + 0.5) / audio.peaks.length) * 100
            const inRange = barPct >= startPct && barPct <= endPct
            const heightPct = Math.max(10, Math.round(peak * 96))
            return (
              <div
                key={i}
                className="flex-1 rounded-full transition-colors duration-75"
                style={{
                  height: `${heightPct}%`,
                  backgroundColor: inRange ? accentColor : 'var(--sf-waveform-idle)',
                  opacity: inRange ? 0.94 : 0.72,
                }}
              />
            )
          })}
        </div>

        {/* Left & Right outside dimmed curtains */}
        <div
          className="absolute inset-y-0 left-0 pointer-events-none"
          style={{
            width: `${startPct}%`,
            backgroundColor: 'var(--sf-waveform-curtain)',
          }}
        />
        <div
          className="absolute inset-y-0 right-0 pointer-events-none"
          style={{
            width: `${Math.max(0, 100 - endPct)}%`,
            backgroundColor: 'var(--sf-waveform-curtain)',
          }}
        />

        {/* Selected draggable clip region */}
        <div
          onPointerDown={(e) => handlePointerDown(e, 'window')}
          title="Drag to slide clip window"
          className="absolute inset-y-0 border-y-2 cursor-grab active:cursor-grabbing"
          style={{
            left: `${startPct}%`,
            width: `${Math.max(0, endPct - startPct)}%`,
            borderColor: accentColor,
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
          }}
        >
          {/* Visual fade-in ramp */}
          {fadeIn > 0 && (
            <div
              className="absolute inset-y-0 left-0 pointer-events-none"
              style={{
                width: `${fadeInPct}%`,
                background:
                  'linear-gradient(to right, var(--sf-waveform-fade), transparent)',
              }}
            />
          )}
          {/* Visual fade-out ramp */}
          {fadeOut > 0 && (
            <div
              className="absolute inset-y-0 right-0 pointer-events-none"
              style={{
                width: `${fadeOutPct}%`,
                background:
                  'linear-gradient(to left, var(--sf-waveform-fade), transparent)',
              }}
            />
          )}
        </div>

        {/* Subtle lyric sync markers */}
        {lyricTimestamps.map((t, idx) => {
          const pct = (t / dur) * 100
          if (pct < startPct || pct > endPct) return null
          return (
            <div
              key={`${t}-${idx}`}
              className="absolute bottom-0 w-[2px] h-2.5 rounded-t-full pointer-events-none z-10"
              style={{
                left: `${pct}%`,
                backgroundColor: 'var(--sf-lyric-tick)',
              }}
            />
          )
        })}

        {/* Playhead line */}
        <div
          className="absolute inset-y-0 w-[2px] pointer-events-none z-10"
          style={{
            left: `${playheadPct}%`,
            backgroundColor: 'var(--sf-playhead)',
            boxShadow: '0 0 8px rgba(0, 0, 0, 0.35)',
          }}
        />

        {/* Left Trim Handle */}
        <button
          type="button"
          id={`${idPrefix}trim-handle-start`}
          aria-label="Trim start handle"
          onPointerDown={(e) => handlePointerDown(e, 'start')}
          className={`absolute inset-y-0 ${
            compact ? '-ml-3.5 w-7' : '-ml-2.5 w-5'
          } z-20 flex items-center justify-center cursor-ew-resize group focus:outline-none`}
          style={{ left: `${startPct}%` }}
        >
          <span
            className="h-full w-2.5 rounded-l-md flex items-center justify-center shadow-md"
            style={{ backgroundColor: accentColor }}
          >
            <span className="h-5 w-[2px] rounded-full bg-black/70" />
          </span>
        </button>

        {/* Right Trim Handle */}
        <button
          type="button"
          id={`${idPrefix}trim-handle-end`}
          aria-label="Trim end handle"
          onPointerDown={(e) => handlePointerDown(e, 'end')}
          className={`absolute inset-y-0 ${
            compact ? '-ml-3.5 w-7' : '-ml-2.5 w-5'
          } z-20 flex items-center justify-center cursor-ew-resize group focus:outline-none`}
          style={{ left: `${endPct}%` }}
        >
          <span
            className="h-full w-2.5 rounded-r-md flex items-center justify-center shadow-md"
            style={{ backgroundColor: accentColor }}
          >
            <span className="h-5 w-[2px] rounded-full bg-black/70" />
          </span>
        </button>
      </div>

      {/* Quick Clip Length Presets + Fade Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {([15, 30, 60, 'full'] as const).map((preset) => {
            const isFull = preset === 'full'
            const disabled = !isFull && dur < preset
            const active = isFull
              ? Math.abs(clipDuration - dur) < 0.2
              : Math.abs(clipDuration - preset) < 0.25
            return (
              <button
                key={String(preset)}
                type="button"
                id={`${idPrefix}clip-preset-${preset}`}
                disabled={disabled}
                onClick={() => applyDurationPreset(preset)}
                className={`${
                  compact ? 'px-2.5 py-1.5' : 'px-2.5 py-1'
                } rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                    : disabled
                      ? 'bg-[var(--sf-subtle)] text-[var(--sf-text-muted)] opacity-50 cursor-not-allowed'
                      : 'bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)]'
                }`}
              >
                {isFull ? (compact ? 'Full' : 'Full Track') : `${preset}s`}
              </button>
            )
          })}
        </div>

        {/* Fade-in / Fade-out controls */}
        {compact ? (
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              id="mobile-fade-in-pill"
              onClick={() => onChangeFade(cycleFadeValue(fadeIn), fadeOut)}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium font-mono-tabular bg-[var(--sf-surface-alt)] text-[var(--sf-text)] border border-[var(--sf-border)] hover:border-[var(--sf-border-strong)] active:scale-95 transition-all"
              title="Tap to cycle fade-in duration"
            >
              In: {fadeIn === 0 ? 'Off' : `${fadeIn}s`}
            </button>
            <button
              type="button"
              id="mobile-fade-out-pill"
              onClick={() => onChangeFade(fadeIn, cycleFadeValue(fadeOut))}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium font-mono-tabular bg-[var(--sf-surface-alt)] text-[var(--sf-text)] border border-[var(--sf-border)] hover:border-[var(--sf-border-strong)] active:scale-95 transition-all"
              title="Tap to cycle fade-out duration"
            >
              Out: {fadeOut === 0 ? 'Off' : `${fadeOut}s`}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 text-[var(--sf-text-secondary)]">
              <span>Fade In</span>
              <select
                id="fade-in-select"
                value={fadeIn}
                onChange={(e) => onChangeFade(Number(e.target.value), fadeOut)}
                className="bg-[var(--sf-surface-alt)] text-[var(--sf-text)] rounded-md px-1.5 py-1 border border-[var(--sf-border)] focus:outline-none focus:border-[var(--sf-border-strong)]"
              >
                <option value={0}>Off</option>
                <option value={1}>1s</option>
                <option value={2}>2s</option>
                <option value={3}>3s</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-[var(--sf-text-secondary)]">
              <span>Out</span>
              <select
                id="fade-out-select"
                value={fadeOut}
                onChange={(e) => onChangeFade(fadeIn, Number(e.target.value))}
                className="bg-[var(--sf-surface-alt)] text-[var(--sf-text)] rounded-md px-1.5 py-1 border border-[var(--sf-border)] focus:outline-none focus:border-[var(--sf-border-strong)]"
              >
                <option value={0}>Off</option>
                <option value={1}>1s</option>
                <option value={2}>2s</option>
                <option value={3}>3s</option>
              </select>
            </label>
          </div>
        )}
      </div>
    </div>
  )
}
