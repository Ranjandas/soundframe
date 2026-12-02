import React, { useRef, useState } from 'react'
import {
  AudioLines,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  Music,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Type,
} from 'lucide-react'
import { formatTime } from '../lib/canvasRenderer'
import { LyricsPanel } from './LyricsPanel'
import { WaveformTrimmer } from './WaveformTrimmer'
import {
  ASPECT_PRESETS,
  type LoadedAudio,
  type LoadedImage,
  type LyricsConfig,
  type ProjectConfig,
  type TemplateId,
  type VisualizerStyle,
} from '../types'

interface InspectorPanelProps {
  config: ProjectConfig
  audio: LoadedAudio | null
  image: LoadedImage | null
  accentColor: string
  displayTime: number
  isDecodingAudio: boolean
  canExport: boolean
  isExporting: boolean
  isSyncMode: boolean
  syncIndex: number
  onUploadPhoto: (file: File) => void
  onUploadAudio: (file: File) => void
  onUpdateConfig: (patch: Partial<ProjectConfig>) => void
  onUpdateLyrics: (patch: Partial<LyricsConfig>) => void
  onSeek: (trackTime: number) => void
  onToggleSyncMode: () => void
  onStampSyncLine: () => void
  onUndoSyncTap: () => void
  onExport: () => void
}

type MobileTab = 'media' | 'trim' | 'lyrics' | 'look' | 'export'

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  config,
  audio,
  image,
  accentColor,
  displayTime,
  isDecodingAudio,
  canExport,
  isExporting,
  isSyncMode,
  syncIndex,
  onUploadPhoto,
  onUploadAudio,
  onUpdateConfig,
  onUpdateLyrics,
  onSeek,
  onToggleSyncMode,
  onStampSyncLine,
  onUndoSyncTap,
  onExport,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null)
  const audioInputRef = useRef<HTMLInputElement>(null)
  const [mobileTab, setMobileTab] = useState<MobileTab>('media')

  const swatches = image?.palette.swatches ?? [
    '#f59e0b',
    '#fb7185',
    '#38bdf8',
    '#34d399',
    '#e4e4e7',
  ]

  const preset = ASPECT_PRESETS[config.aspectRatio]
  const clipDur = audio ? Math.max(0, config.trimEnd - config.trimStart) : 0

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onUploadPhoto(file)
    e.target.value = ''
  }

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onUploadAudio(file)
    e.target.value = ''
  }

  const sectionVisible = (tab: MobileTab) =>
    mobileTab === tab ? 'block' : 'hidden lg:block'

  return (
    <aside className="w-full lg:w-[416px] xl:w-[436px] lg:h-full min-h-0 shrink-0 lg:border-l border-white/8 bg-[#111318] flex flex-col">
      {/* Mobile Segmented Tab Bar */}
      <div className="lg:hidden sticky top-14 z-20 px-3 py-2.5 bg-[#111318]/95 backdrop-blur-md border-b border-white/8">
        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#0b0c0f] border border-white/8">
          {(
            [
              { id: 'media', label: 'Media', icon: ImageIcon },
              { id: 'trim', label: 'Trim', icon: Scissors },
              { id: 'lyrics', label: 'Lyrics', icon: FileText },
              { id: 'look', label: 'Look', icon: SlidersHorizontal },
              { id: 'export', label: 'Export', icon: Download },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = mobileTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMobileTab(id)}
                className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Scrollable Inspector Content */}
      <div className="flex-1 overflow-y-auto studio-scroll divide-y divide-white/[0.07] pb-safe">
        {/* 1. MEDIA SECTION */}
        <section className={`p-5 space-y-3.5 ${sectionVisible('media')}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Media
            </h2>
            <span className="text-[11px] text-zinc-500">Drop files anywhere</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Photo Dropzone */}
            <input
              ref={photoInputRef}
              id="photo-file-input"
              type="file"
              accept="image/*"
              onChange={handlePhotoFile}
              className="hidden"
            />
            <button
              type="button"
              id="upload-photo-btn"
              onClick={() => photoInputRef.current?.click()}
              className="group relative flex flex-col items-start gap-2.5 p-3 rounded-xl bg-[#181b22] hover:bg-[#1e222b] border border-white/10 hover:border-white/20 text-left transition-all overflow-hidden"
            >
              <div className="flex items-center justify-between w-full">
                {image ? (
                  <img
                    src={image.url}
                    alt="Uploaded cover thumbnail"
                    className="w-9 h-9 rounded-lg object-cover ring-1 ring-white/15"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-white/[0.06] flex items-center justify-center text-zinc-300 group-hover:text-white">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                )}
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/[0.07] text-zinc-300">
                  {image ? 'Replace' : 'Browse'}
                </span>
              </div>
              <div className="w-full min-w-0">
                <p className="text-xs font-semibold text-zinc-100 truncate">
                  {image ? image.fileName : 'Cover Photo'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                  {image ? `${image.width}×${image.height}` : 'JPG, PNG, WebP'}
                </p>
              </div>
            </button>

            {/* Audio Dropzone */}
            <input
              ref={audioInputRef}
              id="audio-file-input"
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac"
              onChange={handleAudioFile}
              className="hidden"
            />
            <button
              type="button"
              id="upload-audio-btn"
              onClick={() => audioInputRef.current?.click()}
              className="group relative flex flex-col items-start gap-2.5 p-3 rounded-xl bg-[#181b22] hover:bg-[#1e222b] border border-white/10 hover:border-white/20 text-left transition-all overflow-hidden"
            >
              <div className="flex items-center justify-between w-full">
                <div
                  className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: audio
                      ? `${accentColor}26`
                      : 'rgba(255,255,255,0.06)',
                    color: audio ? accentColor : '#d4d4d8',
                  }}
                >
                  <Music className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white/[0.07] text-zinc-300">
                  {isDecodingAudio ? 'Decoding…' : audio ? 'Replace' : 'Browse'}
                </span>
              </div>
              <div className="w-full min-w-0">
                <p className="text-xs font-semibold text-zinc-100 truncate">
                  {audio ? audio.fileName : 'Audio Track'}
                </p>
                <p className="text-[11px] text-zinc-500 truncate mt-0.5 font-mono-tabular">
                  {audio ? formatTime(audio.duration) : 'MP3, WAV, M4A'}
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* 2. AUDIO TRIM & FADES SECTION */}
        <section className={`p-5 space-y-3.5 ${sectionVisible('trim')}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Audio Clip & Fades
            </h2>
            {audio && (
              <span className="text-[11px] text-zinc-500">
                Drag handles or slide window
              </span>
            )}
          </div>

          {audio ? (
            <WaveformTrimmer
              audio={audio}
              trimStart={config.trimStart}
              trimEnd={config.trimEnd}
              fadeIn={config.fadeIn}
              fadeOut={config.fadeOut}
              currentTime={displayTime}
              accentColor={accentColor}
              lyricTimestamps={
                config.lyrics.enabled
                  ? config.lyrics.lines.map((l) => l.time)
                  : []
              }
              onChangeTrim={(start, end) =>
                onUpdateConfig({ trimStart: start, trimEnd: end })
              }
              onChangeFade={(fadeIn, fadeOut) =>
                onUpdateConfig({ fadeIn, fadeOut })
              }
              onSeek={onSeek}
            />
          ) : (
            <div className="rounded-xl border border-dashed border-white/12 bg-white/[0.02] px-4 py-6 text-center">
              <p className="text-xs text-zinc-400">
                Upload an audio track or tap <strong className="text-zinc-200">Try Demo</strong> to trim your highlight and preview the waveform.
              </p>
            </div>
          )}
        </section>

        {/* 2.5 SYNCED LYRICS SECTION */}
        <section className={`p-5 ${sectionVisible('lyrics')}`}>
          <LyricsPanel
            lyrics={config.lyrics}
            trimStart={config.trimStart}
            trimEnd={config.trimEnd}
            hasAudio={Boolean(audio)}
            currentTime={displayTime}
            accentColor={accentColor}
            isSyncMode={isSyncMode}
            syncIndex={syncIndex}
            onUpdateLyrics={onUpdateLyrics}
            onSeek={onSeek}
            onToggleSyncMode={onToggleSyncMode}
            onStampSyncLine={onStampSyncLine}
            onUndoSyncTap={onUndoSyncTap}
          />
        </section>

        {/* 3. LOOK, VISUALIZER & FRAMING SECTION */}
        <section className={`p-5 space-y-5 ${sectionVisible('look')}`}>
          {/* Template Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <Layers className="w-3.5 h-3.5" />
              <h2>Player Template</h2>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    id: 'streaming',
                    name: 'Streaming',
                    desc: 'Cover & blur',
                  },
                  {
                    id: 'glass-dock',
                    name: 'Glass Dock',
                    desc: 'Full photo & dock',
                  },
                  {
                    id: 'glass-cover',
                    name: 'Glass Cover',
                    desc: 'Cover, blur & dock',
                  },
                  {
                    id: 'lyrics-hero',
                    name: 'Lyrics Hero',
                    desc: 'Lyrics focus',
                  },
                ] as { id: TemplateId; name: string; desc: string }[]
              ).map((tpl) => {
                const active = config.template === tpl.id
                return (
                  <button
                    key={tpl.id}
                    id={`template-btn-${tpl.id}`}
                    type="button"
                    onClick={() => onUpdateConfig({ template: tpl.id })}
                    className={`p-2.5 rounded-xl text-left border transition-all ${
                      active
                        ? 'bg-white/[0.10] border-white/30 text-white'
                        : 'bg-[#171a21] border-white/8 text-zinc-400 hover:text-zinc-200 hover:border-white/16'
                    }`}
                  >
                    <p className="text-xs font-semibold">{tpl.name}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{tpl.desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* EQ Visualizer Style */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <AudioLines className="w-3.5 h-3.5" />
              <h2>EQ Visualizer</h2>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'bars', label: 'EQ Bars' },
                  { id: 'mirrored', label: 'Mirrored' },
                  { id: 'pill', label: 'Pill Wave' },
                ] as { id: VisualizerStyle; label: string }[]
              ).map((item) => {
                const active = config.visualizerStyle === item.id
                return (
                  <button
                    key={item.id}
                    id={`visualizer-btn-${item.id}`}
                    type="button"
                    onClick={() => onUpdateConfig({ visualizerStyle: item.id })}
                    className={`py-2 px-2.5 rounded-xl text-xs font-medium border transition-all ${
                      active
                        ? 'bg-zinc-100 text-zinc-950 border-transparent'
                        : 'bg-[#171a21] text-zinc-300 border-white/8 hover:border-white/18'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Accent Color (Auto-extracted + Swatches + Manual Picker) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Accent Color
              </h2>
              <button
                type="button"
                id="auto-color-toggle"
                onClick={() =>
                  onUpdateConfig({ useAutoAccent: !config.useAutoAccent })
                }
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors ${
                  config.useAutoAccent
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'bg-white/[0.06] text-zinc-400 border border-white/10 hover:text-zinc-200'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto from Photo</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {swatches.map((hex) => {
                const selected =
                  !config.useAutoAccent &&
                  config.manualAccent.toLowerCase() === hex.toLowerCase()
                const isAutoMatch =
                  config.useAutoAccent &&
                  accentColor.toLowerCase() === hex.toLowerCase()
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Select color ${hex}`}
                    onClick={() =>
                      onUpdateConfig({
                        useAutoAccent: false,
                        manualAccent: hex,
                      })
                    }
                    className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                      selected || isAutoMatch
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111318]'
                        : 'ring-1 ring-white/15'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                )
              })}

              {/* Custom color picker */}
              <label
                title="Pick any custom accent color"
                className="relative ml-auto flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#171a21] border border-white/10 hover:border-white/20 cursor-pointer text-xs text-zinc-300"
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/25"
                  style={{ backgroundColor: accentColor }}
                />
                <span className="font-mono-tabular text-[11px] uppercase">
                  {accentColor}
                </span>
                <input
                  id="custom-color-input"
                  type="color"
                  value={accentColor}
                  onChange={(e) =>
                    onUpdateConfig({
                      useAutoAccent: false,
                      manualAccent: e.target.value,
                    })
                  }
                  className="sr-only"
                />
              </label>
            </div>
          </div>

          {/* Progress Bar Timestamp Mode */}
          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Progress Bar Timestamps
            </h2>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0c0d10] border border-white/8">
              <button
                type="button"
                id="timestamp-mode-clip"
                onClick={() => onUpdateConfig({ timestampMode: 'clip' })}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                  config.timestampMode === 'clip'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Clip Time (0:00)
              </button>
              <button
                type="button"
                id="timestamp-mode-track"
                onClick={() => onUpdateConfig({ timestampMode: 'track' })}
                className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                  config.timestampMode === 'track'
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Original Song Time
              </button>
            </div>
          </div>

          {/* Photo Framing Controls */}
          <div className="space-y-2.5 pt-1 border-t border-white/[0.06]">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Photo Framing
              </h2>
              <button
                type="button"
                id="reset-framing-btn"
                onClick={() =>
                  onUpdateConfig({
                    framing: { zoom: 1, offsetX: 0, offsetY: 0 },
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-100 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-400 w-10">Zoom</span>
              <input
                id="photo-zoom-slider"
                type="range"
                min={1}
                max={2.4}
                step={0.02}
                value={config.framing.zoom}
                onChange={(e) =>
                  onUpdateConfig({
                    framing: {
                      ...config.framing,
                      zoom: Number(e.target.value),
                    },
                  })
                }
                className="studio-slider flex-1"
              />
              <span className="font-mono-tabular text-xs text-zinc-300 w-11 text-right">
                {config.framing.zoom.toFixed(2)}×
              </span>
            </div>
            <p className="text-[11px] text-zinc-500">
              Tip: drag directly on the live preview to adjust the focal point.
            </p>
          </div>

          {/* Optional Song Title & Artist Toggle */}
          <div className="space-y-3 pt-1 border-t border-white/[0.06]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Type className="w-3.5 h-3.5" />
                <h2>Song Title & Artist</h2>
              </div>
              <button
                type="button"
                id="toggle-track-text-btn"
                role="switch"
                aria-checked={config.showTrackText}
                onClick={() =>
                  onUpdateConfig({ showTrackText: !config.showTrackText })
                }
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                  config.showTrackText ? 'bg-amber-400' : 'bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-zinc-950 transition-transform ${
                    config.showTrackText ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {config.showTrackText && (
              <div className="grid grid-cols-1 gap-2">
                <input
                  id="track-title-input"
                  type="text"
                  value={config.title}
                  onChange={(e) => onUpdateConfig({ title: e.target.value })}
                  placeholder="Song title"
                  maxLength={60}
                  className="w-full px-3 py-2 rounded-xl bg-[#0c0d10] border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-white/30"
                />
                <input
                  id="track-artist-input"
                  type="text"
                  value={config.artist}
                  onChange={(e) => onUpdateConfig({ artist: e.target.value })}
                  placeholder="Artist name"
                  maxLength={60}
                  className="w-full px-3 py-2 rounded-xl bg-[#0c0d10] border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-white/30"
                />
              </div>
            )}
          </div>
        </section>

        {/* 4. EXPORT SECTION */}
        <section className={`p-5 space-y-4 ${sectionVisible('export')}`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Export Video
            </h2>
            <span className="font-mono-tabular text-[11px] text-zinc-500">
              {preset.width}×{preset.height} · H.264 MP4
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-zinc-400">Frame Rate</span>
            <div className="inline-flex gap-1 p-1 rounded-xl bg-[#0c0d10] border border-white/8">
              {([30, 60] as const).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  id={`fps-btn-${fps}`}
                  onClick={() => onUpdateConfig({ fps })}
                  className={`px-3 py-1 rounded-lg text-xs font-medium font-mono-tabular transition-colors ${
                    config.fps === fps
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {fps} fps
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            id="inspector-export-btn"
            disabled={!canExport || isExporting}
            onClick={onExport}
            className={`w-full py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              canExport && !isExporting
                ? 'bg-zinc-100 text-zinc-950 hover:bg-white active:scale-[0.99] shadow-lg'
                : 'bg-white/10 text-zinc-500 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>
              {canExport
                ? `Export ${clipDur.toFixed(0)}s Instagram MP4`
                : 'Add Photo & Audio to Export'}
            </span>
          </button>

          <p className="text-[11px] text-zinc-500 text-center">
            100% private — rendered offline right on your device.
          </p>
        </section>
      </div>
    </aside>
  )
}
