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
  onChangeTrim: (start: number, end: number) => void
  onChangeFade: (fadeIn: number, fadeOut: number) => void
  onSeek: (trackTime: number) => void
}

const MIN_CLIP_SEC = 2

export const WaveformTrimmer: React.FC<WaveformTrimmerProps> = ({
  audio,
  trimStart,
  trimEnd,
  fadeIn,
  fadeOut,
  currentTime,
  accentColor,
  lyricTimestamps = [],
  onChangeTrim,
  onChangeFade,
  onSeek,
}) => {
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

  const fadeInPct = clipDuration > 0 ? Math.min(45, (fadeIn / clipDuration) * 100) : 0
  const fadeOutPct = clipDuration > 0 ? Math.min(45, (fadeOut / clipDuration) * 100) : 0

  return (
    <div className="space-y-3">
      {/* Header row with clip length & range timestamps */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono-tabular text-zinc-200 font-medium">
            {formatTime(trimStart)} – {formatTime(trimEnd)}
          </span>
          <span className="text-zinc-500">·</span>
          <span className="font-mono-tabular text-zinc-400">
            {clipDuration.toFixed(1)}s clip
          </span>
        </div>
        <span className="font-mono-tabular text-zinc-500">
          Total {formatTime(dur)}
        </span>
      </div>

      {/* Interactive Waveform Canvas Strip */}
      <div
        ref={trackRef}
        id="waveform-trimmer"
        onClick={handleTrackClick}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative h-20 w-full select-none touch-none rounded-xl bg-[#0e1014] border border-white/10 overflow-hidden cursor-pointer"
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
                  backgroundColor: inRange ? accentColor : 'rgba(255, 255, 255, 0.16)',
                  opacity: inRange ? 0.92 : 0.65,
                }}
              />
            )
          })}
        </div>

        {/* Left & Right outside dimmed curtains */}
        <div
          className="absolute inset-y-0 left-0 bg-black/55 pointer-events-none"
          style={{ width: `${startPct}%` }}
        />
        <div
          className="absolute inset-y-0 right-0 bg-black/55 pointer-events-none"
          style={{ width: `${Math.max(0, 100 - endPct)}%` }}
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
                  'linear-gradient(to right, rgba(12,13,16,0.72), rgba(12,13,16,0))',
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
                  'linear-gradient(to left, rgba(12,13,16,0.72), rgba(12,13,16,0))',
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
              className="absolute bottom-0 w-[2px] h-2.5 rounded-t-full bg-white/70 pointer-events-none z-10"
              style={{ left: `${pct}%` }}
            />
          )
        })}

        {/* Playhead line */}
        <div
          className="absolute inset-y-0 w-[2px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] pointer-events-none z-10"
          style={{ left: `${playheadPct}%` }}
        />

        {/* Left Trim Handle */}
        <button
          type="button"
          id="trim-handle-start"
          aria-label="Trim start handle"
          onPointerDown={(e) => handlePointerDown(e, 'start')}
          className="absolute inset-y-0 -ml-2.5 w-5 z-20 flex items-center justify-center cursor-ew-resize group focus:outline-none"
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
          id="trim-handle-end"
          aria-label="Trim end handle"
          onPointerDown={(e) => handlePointerDown(e, 'end')}
          className="absolute inset-y-0 -ml-2.5 w-5 z-20 flex items-center justify-center cursor-ew-resize group focus:outline-none"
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

      {/* Quick Clip Length Presets */}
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
                disabled={disabled}
                onClick={() => applyDurationPreset(preset)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-white text-zinc-950'
                    : disabled
                      ? 'bg-white/[0.03] text-zinc-600 cursor-not-allowed'
                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12]'
                }`}
              >
                {isFull ? 'Full Track' : `${preset}s`}
              </button>
            )
          })}
        </div>

        {/* Fade-in / Fade-out selectors */}
        <div className="flex items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5 text-zinc-400">
            <span>Fade In</span>
            <select
              id="fade-in-select"
              value={fadeIn}
              onChange={(e) => onChangeFade(Number(e.target.value), fadeOut)}
              className="bg-white/[0.07] text-zinc-200 rounded-md px-1.5 py-1 border border-white/10 focus:outline-none focus:border-white/30"
            >
              <option value={0}>Off</option>
              <option value={1}>1s</option>
              <option value={2}>2s</option>
              <option value={3}>3s</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-zinc-400">
            <span>Out</span>
            <select
              id="fade-out-select"
              value={fadeOut}
              onChange={(e) => onChangeFade(fadeIn, Number(e.target.value))}
              className="bg-white/[0.07] text-zinc-200 rounded-md px-1.5 py-1 border border-white/10 focus:outline-none focus:border-white/30"
            >
              <option value={0}>Off</option>
              <option value={1}>1s</option>
              <option value={2}>2s</option>
              <option value={3}>3s</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  )
}
