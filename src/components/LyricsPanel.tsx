import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  Copy,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  detectLyricsScripts,
  detectTextRTL,
  exportLyricsAsLrc,
  formatShortTimestamp,
  makeLyricId,
  parseLyricsInput,
} from '../lib/lyricsUtils'
import type {
  LyricFontStyle,
  LyricLine,
  LyricStyle,
  LyricsConfig,
} from '../types'

interface LyricsPanelProps {
  lyrics: LyricsConfig
  trimStart: number
  trimEnd: number
  hasAudio: boolean
  currentTime: number
  accentColor: string
  isSyncMode: boolean
  syncIndex: number
  onUpdateLyrics: (patch: Partial<LyricsConfig>) => void
  onSeek: (trackTime: number) => void
  onToggleSyncMode: () => void
  onStampSyncLine: () => void
  onUndoSyncTap: () => void
}

const STYLE_OPTIONS: Array<{ id: LyricStyle; label: string; hint: string }> = [
  { id: 'line-focus', label: 'Line Focus', hint: '3-line smooth glide' },
  { id: 'word-reveal', label: 'Word Reveal', hint: 'Progressive sweep' },
  { id: 'subtitle', label: 'Caption', hint: 'Minimal 1–2 line pill' },
  { id: 'paragraph', label: 'Paragraph', hint: 'Scrolling verse sheet' },
]

export const LyricsPanel: React.FC<LyricsPanelProps> = ({
  lyrics,
  trimStart,
  trimEnd,
  hasAudio,
  currentTime,
  accentColor,
  isSyncMode,
  syncIndex,
  onUpdateLyrics,
  onSeek,
  onToggleSyncMode,
  onStampSyncLine,
  onUndoSyncTap,
}) => {
  const [pasteOpen, setPasteOpen] = useState(lyrics.lines.length === 0)
  const prevLineCountRef = useRef(lyrics.lines.length)
  const [rawInput, setRawInput] = useState('')
  const [copiedLrc, setCopiedLrc] = useState(false)
  const lrcFileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (prevLineCountRef.current === 0 && lyrics.lines.length > 0) {
      setPasteOpen(false)
    }
    prevLineCountRef.current = lyrics.lines.length
  }, [lyrics.lines.length])

  const scriptInfo = useMemo(
    () => detectLyricsScripts(lyrics.lines),
    [lyrics.lines],
  )

  const sortedLines = useMemo(
    () =>
      isSyncMode
        ? lyrics.lines
        : [...lyrics.lines].sort((a, b) => a.time - b.time),
    [lyrics.lines, isSyncMode],
  )

  const activeLineId = useMemo(() => {
    let activeId: string | null = null
    for (const line of sortedLines) {
      if (currentTime >= line.time) {
        activeId = line.id
      } else {
        break
      }
    }
    return activeId
  }, [sortedLines, currentTime])

  const handleApplyPasted = () => {
    const parsed = parseLyricsInput(rawInput, trimStart, trimEnd)
    if (parsed.length === 0) return
    onUpdateLyrics({ enabled: true, lines: parsed })
    setRawInput('')
    setPasteOpen(false)
  }

  const handleUploadLrcFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const parsed = parseLyricsInput(text, trimStart, trimEnd)
    if (parsed.length > 0) {
      onUpdateLyrics({ enabled: true, lines: parsed })
      setPasteOpen(false)
    }
    e.target.value = ''
  }

  const handleNudgeLine = (id: string, delta: number) => {
    const updated = lyrics.lines.map((l) =>
      l.id === id ? { ...l, time: Math.max(0, +(l.time + delta).toFixed(2)) } : l,
    )
    onUpdateLyrics({ lines: updated })
  }

  const handleEditLineText = (id: string, text: string) => {
    const updated = lyrics.lines.map((l) => (l.id === id ? { ...l, text } : l))
    onUpdateLyrics({ lines: updated })
  }

  const handleDeleteLine = (id: string) => {
    onUpdateLyrics({ lines: lyrics.lines.filter((l) => l.id !== id) })
  }

  const handleAddBlankLine = () => {
    const last = sortedLines[sortedLines.length - 1]
    const nextTime = last
      ? Math.min(trimEnd - 0.3, +(last.time + 2.5).toFixed(2))
      : +(trimStart + 0.5).toFixed(2)
    const nextLine: LyricLine = {
      id: makeLyricId(),
      time: Math.max(0, nextTime),
      text: 'New lyric line',
    }
    onUpdateLyrics({ enabled: true, lines: [...lyrics.lines, nextLine] })
  }

  const handleShiftAll = (delta: number) => {
    const updated = lyrics.lines.map((l) => ({
      ...l,
      time: Math.max(0, +(l.time + delta).toFixed(2)),
    }))
    onUpdateLyrics({ lines: updated })
  }

  const handleCopyLrc = async () => {
    if (lyrics.lines.length === 0) return
    try {
      await navigator.clipboard.writeText(exportLyricsAsLrc(lyrics.lines))
      setCopiedLrc(true)
      setTimeout(() => setCopiedLrc(false), 1800)
    } catch {
      // Fallback ignored if clipboard unavailable
    }
  }

  return (
    <div className="space-y-4">
      {/* Header + Master Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-zinc-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Synced Lyrics
          </h2>
          {lyrics.lines.length > 0 && (
            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400">
              {scriptInfo.label}
            </span>
          )}
        </div>

        <button
          type="button"
          id="toggle-lyrics-btn"
          role="switch"
          aria-checked={lyrics.enabled}
          onClick={() => onUpdateLyrics({ enabled: !lyrics.enabled })}
          className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
            lyrics.enabled ? 'bg-amber-400' : 'bg-white/15'
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 rounded-full bg-zinc-950 transition-transform ${
              lyrics.enabled ? 'translate-x-4.5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {!lyrics.enabled ? (
        <p className="text-xs text-zinc-500 leading-relaxed">
          Turn on Synced Lyrics to overlay timed cover lyrics in any language (Latin, Malayalam, Hindi, Tamil, Arabic RTL, Japanese &amp; more) with Tap-to-Sync timing.
        </p>
      ) : (
        <div className="space-y-4">
          {/* Style Grid */}
          <div className="grid grid-cols-2 gap-1.5">
            {STYLE_OPTIONS.map((opt) => {
              const active = lyrics.style === opt.id
              return (
                <button
                  key={opt.id}
                  id={`lyric-style-${opt.id}`}
                  type="button"
                  onClick={() => onUpdateLyrics({ style: opt.id })}
                  className={`p-2.5 rounded-xl text-left border transition-all ${
                    active
                      ? 'bg-white/[0.10] border-white/30 text-white'
                      : 'bg-[#171a21] border-white/8 text-zinc-400 hover:text-zinc-200 hover:border-white/16'
                  }`}
                >
                  <p className="text-xs font-semibold">{opt.label}</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">{opt.hint}</p>
                </button>
              )
            })}
          </div>

          {/* Font Family & Size */}
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex gap-1 p-1 rounded-xl bg-[#0c0d10] border border-white/8">
              {(
                [
                  { id: 'sans', label: 'Sans' },
                  { id: 'serif', label: 'Serif' },
                ] as Array<{ id: LyricFontStyle; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  id={`lyric-font-${f.id}`}
                  type="button"
                  onClick={() => onUpdateLyrics({ fontStyle: f.id })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    lyrics.fontStyle === f.id
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-1">
              <span className="text-xs text-zinc-400">Size</span>
              <input
                id="lyric-size-slider"
                type="range"
                min={0.85}
                max={1.25}
                step={0.05}
                value={lyrics.fontScale}
                onChange={(e) =>
                  onUpdateLyrics({ fontScale: Number(e.target.value) })
                }
                className="studio-slider flex-1"
              />
              <span className="font-mono-tabular text-[11px] text-zinc-300 w-9 text-right">
                {Math.round(lyrics.fontScale * 100)}%
              </span>
            </div>
          </div>

          {/* Paste Lyrics or Import .LRC */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                id="toggle-paste-lyrics-btn"
                onClick={() => setPasteOpen((prev) => !prev)}
                className="text-xs font-medium text-zinc-300 hover:text-white underline underline-offset-4 decoration-white/25"
              >
                {pasteOpen
                  ? 'Hide Paste Box'
                  : lyrics.lines.length > 0
                    ? 'Replace / Paste Lyrics'
                    : 'Paste Lyrics'}
              </button>

              <div className="flex items-center gap-1.5">
                <input
                  ref={lrcFileInputRef}
                  type="file"
                  accept=".lrc,.txt,text/plain"
                  onChange={handleUploadLrcFile}
                  className="hidden"
                />
                <button
                  type="button"
                  id="upload-lrc-btn"
                  onClick={() => lrcFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12] border border-white/8 transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  <span>Import .LRC</span>
                </button>

                {lyrics.lines.length > 0 && (
                  <button
                    type="button"
                    id="copy-lrc-btn"
                    onClick={handleCopyLrc}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-white/[0.06] text-zinc-300 hover:bg-white/[0.12] border border-white/8 transition-colors"
                    title="Copy synced lyrics as LRC"
                  >
                    {copiedLrc ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedLrc ? 'Copied' : 'Copy LRC'}</span>
                  </button>
                )}
              </div>
            </div>

            {pasteOpen && (
              <div className="space-y-2 p-3 rounded-xl bg-[#0c0d10] border border-white/10">
                <textarea
                  id="lyrics-paste-textarea"
                  rows={4}
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Paste plain lyrics (1 line per row) or [mm:ss.xx] LRC lines in any language…"
                  className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none resize-y leading-relaxed"
                />
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/8">
                  <span className="text-[11px] text-zinc-500">
                    Auto-detects LRC timestamps &amp; script
                  </span>
                  <button
                    type="button"
                    id="apply-lyrics-btn"
                    disabled={!rawInput.trim()}
                    onClick={handleApplyPasted}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 text-zinc-950 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Load Lyrics
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Tap-to-Sync Cover Controls */}
          {sortedLines.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  id="start-tap-sync-btn"
                  disabled={!hasAudio}
                  onClick={onToggleSyncMode}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all ${
                    isSyncMode
                      ? 'bg-amber-400 text-zinc-950 hover:bg-amber-300'
                      : hasAudio
                        ? 'bg-white/[0.09] text-zinc-100 hover:bg-white/[0.15] border border-white/12'
                        : 'bg-white/[0.04] text-zinc-600 cursor-not-allowed'
                  }`}
                >
                  {isSyncMode
                    ? 'Stop Tap-to-Sync'
                    : hasAudio
                      ? 'Start Tap-to-Sync (for Covers)'
                      : 'Upload Audio to Tap-to-Sync'}
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleShiftAll(-0.5)}
                    title="Shift all lines 0.5s earlier"
                    className="px-2 py-2 rounded-xl text-[11px] font-mono-tabular bg-white/[0.05] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.1] border border-white/8"
                  >
                    -0.5s
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShiftAll(0.5)}
                    title="Shift all lines 0.5s later"
                    className="px-2 py-2 rounded-xl text-[11px] font-mono-tabular bg-white/[0.05] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.1] border border-white/8"
                  >
                    +0.5s
                  </button>
                </div>
              </div>

              {/* Active Tap-to-Sync Studio Banner */}
              {isSyncMode && syncIndex < sortedLines.length && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-amber-200">
                      Next ({syncIndex + 1}/{sortedLines.length}):
                    </span>
                    {syncIndex > 0 && (
                      <button
                        type="button"
                        id="undo-sync-tap-btn"
                        onClick={onUndoSyncTap}
                        className="inline-flex items-center gap-1 text-[11px] text-amber-200/80 hover:text-white"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo tap</span>
                      </button>
                    )}
                  </div>
                  <p
                    dir={detectTextRTL(sortedLines[syncIndex].text) ? 'rtl' : 'ltr'}
                    className="text-xs font-medium text-white truncate px-2 py-1 rounded-lg bg-black/35"
                  >
                    {sortedLines[syncIndex].text}
                  </p>
                  <button
                    type="button"
                    id="tap-stamp-line-btn"
                    onClick={onStampSyncLine}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-zinc-950 active:scale-[0.98] transition-transform"
                    style={{ backgroundColor: accentColor }}
                  >
                    TAP TO STAMP LINE (or Spacebar)
                  </button>
                </div>
              )}

              {/* Synced Lyric Timeline List */}
              <div className="space-y-1.5 max-h-56 overflow-y-auto studio-scroll pr-0.5">
                {sortedLines.map((line, i) => {
                  const isActive = line.id === activeLineId
                  const isNextToSync = isSyncMode && i === syncIndex
                  const rtl = detectTextRTL(line.text)
                  return (
                    <div
                      key={line.id}
                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-xs transition-colors ${
                        isNextToSync
                          ? 'bg-amber-500/12 border-amber-400/40'
                          : isActive
                            ? 'bg-white/[0.08] border-white/25'
                            : 'bg-[#0c0d10] border-white/8'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSeek(line.time)}
                        title="Jump preview to this line"
                        className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-md bg-white/[0.07] text-zinc-200 hover:bg-white/[0.15] shrink-0"
                      >
                        {formatShortTimestamp(line.time)}
                      </button>

                      <input
                        type="text"
                        dir={rtl ? 'rtl' : 'ltr'}
                        value={line.text}
                        onChange={(e) => handleEditLineText(line.id, e.target.value)}
                        aria-label={`Lyric line ${i + 1}`}
                        className="flex-1 min-w-0 bg-transparent text-xs text-zinc-100 focus:outline-none truncate focus:text-clip"
                      />

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleNudgeLine(line.id, -0.2)}
                          title="Nudge 0.2s earlier"
                          className="px-1 py-0.5 rounded text-[10px] font-mono-tabular text-zinc-500 hover:text-zinc-200 hover:bg-white/10"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNudgeLine(line.id, 0.2)}
                          title="Nudge 0.2s later"
                          className="px-1 py-0.5 rounded text-[10px] font-mono-tabular text-zinc-500 hover:text-zinc-200 hover:bg-white/10"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteLine(line.id)}
                          aria-label={`Delete lyric line ${i + 1}`}
                          className="p-1 rounded text-zinc-500 hover:text-red-400 hover:bg-white/10"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <button
                type="button"
                id="add-lyric-line-btn"
                onClick={handleAddBlankLine}
                className="w-full py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-100 bg-white/[0.03] hover:bg-white/[0.07] border border-dashed border-white/12 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Line</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
