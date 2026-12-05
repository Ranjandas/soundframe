import React, { useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  Layers,
  Music,
  RotateCcw,
  Scissors,
  Sparkles,
  Type,
} from 'lucide-react'
import { formatTime } from '../lib/canvasRenderer'
import { LyricsPanel } from './LyricsPanel'
import { WaveformTrimmer } from './WaveformTrimmer'
import type {
  LoadedAudio,
  LoadedImage,
  LyricsConfig,
  ProjectConfig,
  TemplateId,
  VisualizerStyle,
} from '../types'

export type MobileEditorTab = 'media' | 'trim' | 'style' | 'lyrics' | 'text'
type StyleSubTab = 'template' | 'eq' | 'color'

interface MobileBottomEditorProps {
  activeTab: MobileEditorTab | null
  onChangeTab: (tab: MobileEditorTab | null) => void
  config: ProjectConfig
  audio: LoadedAudio | null
  image: LoadedImage | null
  accentColor: string
  displayTime: number
  isDecodingAudio: boolean
  isLoadingDemo: boolean
  isSyncMode: boolean
  syncIndex: number
  onUploadPhoto: (file: File) => void
  onUploadAudio: (file: File) => void
  onLoadDemo: () => void
  onUpdateConfig: (patch: Partial<ProjectConfig>) => void
  onUpdateLyrics: (patch: Partial<LyricsConfig>) => void
  onSeek: (trackTime: number) => void
  onToggleSyncMode: () => void
  onStampSyncLine: () => void
  onUndoSyncTap: () => void
}

const TAB_TITLES: Record<MobileEditorTab, string> = {
  media: 'Media',
  trim: 'Trim & Fades',
  style: 'Style',
  lyrics: 'Lyrics',
  text: 'Text',
}

const DOCK_ITEMS: ReadonlyArray<{
  id: MobileEditorTab
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'trim', label: 'Trim', icon: Scissors },
  { id: 'style', label: 'Style', icon: Layers },
  { id: 'lyrics', label: 'Lyrics', icon: FileText },
  { id: 'text', label: 'Text', icon: Type },
]

export const MobileBottomEditor: React.FC<MobileBottomEditorProps> = ({
  activeTab,
  onChangeTab,
  config,
  audio,
  image,
  accentColor,
  displayTime,
  isDecodingAudio,
  isLoadingDemo,
  isSyncMode,
  syncIndex,
  onUploadPhoto,
  onUploadAudio,
  onLoadDemo,
  onUpdateConfig,
  onUpdateLyrics,
  onSeek,
  onToggleSyncMode,
  onStampSyncLine,
  onUndoSyncTap,
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [styleSubTab, setStyleSubTab] = useState<StyleSubTab>('template')
  const mobilePhotoInputRef = useRef<HTMLInputElement>(null)
  const mobileAudioInputRef = useRef<HTMLInputElement>(null)

  const swatches = image?.palette.swatches ?? [
    '#f59e0b',
    '#fb7185',
    '#38bdf8',
    '#34d399',
    '#e4e4e7',
  ]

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

  return (
    <div className="lg:hidden shrink-0 flex flex-col">
      {/* Hidden native file inputs accessible from any sheet pane */}
      <input
        ref={mobilePhotoInputRef}
        id="mobile-photo-file-input"
        type="file"
        accept="image/*"
        onChange={handlePhotoFile}
        className="hidden"
      />
      <input
        ref={mobileAudioInputRef}
        id="mobile-audio-file-input"
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac"
        onChange={handleAudioFile}
        className="hidden"
      />

      {/* Collapsible / Expandable Bottom Tool Sheet */}
      {activeTab !== null && (
        <div
          id="mobile-tool-sheet"
          className="relative z-20 rounded-t-2xl border-t border-[var(--sf-border)] bg-[var(--sf-panel)] shadow-[0_-12px_32px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden transition-[height] duration-200 ease-out"
          style={{
            height: isExpanded ? 'min(380px, 54dvh)' : 'min(264px, 37dvh)',
          }}
        >
          {/* Sheet Header */}
          <div className="grid grid-cols-3 items-center px-3.5 py-2 border-b border-[var(--sf-border)] shrink-0">
            <button
              type="button"
              id="mobile-sheet-expand-btn"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="justify-self-start flex items-center gap-1.5 text-xs font-semibold text-[var(--sf-text)]"
              aria-label={isExpanded ? 'Shrink tool sheet' : 'Expand tool sheet'}
            >
              <span>{TAB_TITLES[activeTab]}</span>
              <span
                className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded font-medium border"
                style={{
                  backgroundColor: 'var(--sf-badge-amber-bg)',
                  color: 'var(--sf-badge-amber-text)',
                  borderColor: 'var(--sf-badge-amber-border)',
                }}
              >
                <span>{isExpanded ? 'Shrink' : 'Expand'}</span>
                {isExpanded ? (
                  <ChevronDown className="w-2.5 h-2.5" />
                ) : (
                  <ChevronUp className="w-2.5 h-2.5" />
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label="Toggle tool sheet size"
              className="justify-self-center py-1 px-3"
            >
              <span className="block w-9 h-1 rounded-full bg-[var(--sf-handle)]" />
            </button>

            <button
              type="button"
              id="mobile-sheet-done-btn"
              onClick={() => onChangeTab(null)}
              className="justify-self-end px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--sf-subtle)] hover:bg-[var(--sf-subtle-hover)] text-[var(--sf-text)] transition-colors"
            >
              Done
            </button>
          </div>

          {/* Scrollable Sheet Body */}
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3.5">
            {/* TAB: MEDIA */}
            {activeTab === 'media' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    id="mobile-upload-photo-btn"
                    onClick={() => mobilePhotoInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-left transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      {image ? (
                        <img
                          src={image.url}
                          alt="Uploaded cover thumbnail"
                          className="w-7 h-7 rounded-lg object-cover ring-1 ring-black/15"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-[var(--sf-subtle)] flex items-center justify-center text-[var(--sf-text-secondary)]">
                          <ImageIcon className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)]">
                        {image ? 'Swap' : 'Add'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--sf-text)] truncate">
                        {image ? image.fileName : 'Cover Photo'}
                      </p>
                      <p className="text-[11px] text-[var(--sf-text-muted)] truncate">
                        {image ? `${image.width}×${image.height}` : 'JPG, PNG, WebP'}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    id="mobile-upload-audio-btn"
                    onClick={() => mobileAudioInputRef.current?.click()}
                    className="p-2.5 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-left transition-colors space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{
                          backgroundColor: audio
                            ? `${accentColor}26`
                            : 'var(--sf-subtle)',
                          color: audio ? accentColor : 'var(--sf-text-secondary)',
                        }}
                      >
                        <Music className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)]">
                        {isDecodingAudio ? '…' : audio ? 'Swap' : 'Add'}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--sf-text)] truncate">
                        {audio ? audio.fileName : 'Audio Track'}
                      </p>
                      <p className="text-[11px] font-mono-tabular text-[var(--sf-text-muted)] truncate">
                        {audio ? formatTime(audio.duration) : 'MP3, WAV, M4A'}
                      </p>
                    </div>
                  </button>
                </div>

                {!image && !audio && (
                  <button
                    type="button"
                    id="mobile-quick-demo-btn"
                    disabled={isLoadingDemo}
                    onClick={onLoadDemo}
                    className="w-full py-2 px-3 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-semibold text-[var(--sf-text)] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {isLoadingDemo ? 'Loading Demo…' : 'Try Instant Demo Track'}
                    </span>
                  </button>
                )}

                {/* Photo Framing & Zoom */}
                <div className="p-2.5 rounded-xl bg-[var(--sf-surface-alt)] border border-[var(--sf-border)] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--sf-text)]">
                      Photo Framing &amp; Zoom
                    </span>
                    <button
                      type="button"
                      id="mobile-reset-framing-btn"
                      onClick={() =>
                        onUpdateConfig({
                          framing: { zoom: 1, offsetX: 0, offsetY: 0 },
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <input
                      id="mobile-photo-zoom-slider"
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
                      aria-label="Photo framing zoom"
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono-tabular text-xs text-[var(--sf-text)] w-11 text-right">
                      {config.framing.zoom.toFixed(2)}×
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: TRIM */}
            {activeTab === 'trim' &&
              (audio ? (
                <WaveformTrimmer
                  compact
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
                <div className="rounded-xl border border-dashed border-[var(--sf-border)] bg-[var(--sf-surface-alt)] p-4 text-center space-y-3">
                  <p className="text-xs text-[var(--sf-text-secondary)]">
                    Add an audio track or load the demo to trim your highlight clip and fades.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => mobileAudioInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]"
                    >
                      Upload Audio
                    </button>
                    <button
                      type="button"
                      onClick={onLoadDemo}
                      disabled={isLoadingDemo}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] border border-[var(--sf-border)]"
                    >
                      Try Demo
                    </button>
                  </div>
                </div>
              ))}

            {/* TAB: STYLE */}
            {activeTab === 'style' && (
              <div className="space-y-3">
                {/* 3-Way Segmented Sub-Tab */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)]">
                  {(
                    [
                      { id: 'template', label: 'Template' },
                      { id: 'eq', label: 'EQ Bars' },
                      { id: 'color', label: 'Accent' },
                    ] as const
                  ).map((sub) => {
                    const active = styleSubTab === sub.id
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        id={`mobile-style-sub-${sub.id}`}
                        onClick={() => setStyleSubTab(sub.id)}
                        className={`py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] shadow-sm'
                            : 'text-[var(--sf-text-secondary)]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    )
                  })}
                </div>

                {/* Sub-pane: Template Horizontal Swipe Cards */}
                {styleSubTab === 'template' && (
                  <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {(
                      [
                        { id: 'streaming', name: 'Streaming' },
                        { id: 'glass-dock', name: 'Glass Dock' },
                        { id: 'glass-cover', name: 'Glass Cover' },
                        { id: 'lyrics-hero', name: 'Lyrics Hero' },
                      ] as Array<{ id: TemplateId; name: string }>
                    ).map((tpl) => {
                      const active = config.template === tpl.id
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          id={`mobile-template-btn-${tpl.id}`}
                          onClick={() => onUpdateConfig({ template: tpl.id })}
                          className={`shrink-0 w-[100px] p-2 rounded-xl border text-left space-y-1.5 transition-all ${
                            active
                              ? 'bg-[var(--sf-subtle-hover)] border-[var(--sf-border-strong)] text-[var(--sf-text)]'
                              : 'bg-[var(--sf-surface-alt)] border-[var(--sf-border)] text-[var(--sf-text-secondary)]'
                          }`}
                        >
                          {tpl.id === 'streaming' && (
                            <div className="h-14 rounded-lg bg-zinc-900 flex flex-col items-center justify-center gap-1.5 p-1.5">
                              <div
                                className="w-7 h-7 rounded opacity-85"
                                style={{ backgroundColor: accentColor }}
                              />
                              <div className="w-12 h-1 rounded-full bg-white/45" />
                            </div>
                          )}
                          {tpl.id === 'glass-dock' && (
                            <div
                              className="h-14 rounded-lg flex items-end p-1.5"
                              style={{
                                background: `linear-gradient(180deg, ${accentColor}66 0%, #18181b 100%)`,
                              }}
                            >
                              <div className="w-full h-6 rounded-md bg-black/60 border border-white/20" />
                            </div>
                          )}
                          {tpl.id === 'glass-cover' && (
                            <div className="h-14 rounded-lg bg-zinc-900 flex flex-col items-center justify-between p-1.5">
                              <div
                                className="w-6 h-6 rounded opacity-85"
                                style={{ backgroundColor: accentColor }}
                              />
                              <div className="w-full h-5 rounded-md bg-white/10 border border-white/20" />
                            </div>
                          )}
                          {tpl.id === 'lyrics-hero' && (
                            <div className="h-14 rounded-lg bg-zinc-900 flex flex-col justify-between p-1.5">
                              <div className="flex items-center gap-1">
                                <div
                                  className="w-3.5 h-3.5 rounded opacity-85"
                                  style={{ backgroundColor: accentColor }}
                                />
                                <div className="w-8 h-1 rounded bg-white/45" />
                              </div>
                              <div className="space-y-1">
                                <div className="w-14 h-1 rounded bg-white/80 mx-auto" />
                                <div className="w-10 h-1 rounded bg-white/35 mx-auto" />
                              </div>
                              <div
                                className="w-full h-1 rounded opacity-80"
                                style={{ backgroundColor: accentColor }}
                              />
                            </div>
                          )}
                          <p className="text-xs font-semibold truncate">{tpl.name}</p>
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Sub-pane: EQ Style Visual Cards */}
                {styleSubTab === 'eq' && (
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'bars', label: 'EQ Bars' },
                        { id: 'mirrored', label: 'Mirrored' },
                        { id: 'pill', label: 'Pill Wave' },
                      ] as Array<{ id: VisualizerStyle; label: string }>
                    ).map((item) => {
                      const active = config.visualizerStyle === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          id={`mobile-visualizer-btn-${item.id}`}
                          onClick={() => onUpdateConfig({ visualizerStyle: item.id })}
                          className={`p-2.5 rounded-xl border text-center space-y-1.5 transition-all ${
                            active
                              ? 'bg-[var(--sf-subtle-hover)] border-[var(--sf-border-strong)] text-[var(--sf-text)]'
                              : 'bg-[var(--sf-surface-alt)] border-[var(--sf-border)] text-[var(--sf-text-secondary)]'
                          }`}
                        >
                          {item.id === 'bars' && (
                            <div className="h-10 flex items-end justify-center gap-1">
                              <span
                                className="w-1.5 h-4 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-7 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-5 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-8 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-3 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                            </div>
                          )}
                          {item.id === 'mirrored' && (
                            <div className="h-10 flex items-center justify-center gap-1">
                              <span
                                className="w-1.5 h-4 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-8 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-6 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-8 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-1.5 h-4 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                            </div>
                          )}
                          {item.id === 'pill' && (
                            <div className="h-10 flex items-end justify-center gap-1">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-2 h-5 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-2 h-7 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                              <span
                                className="w-2 h-4 rounded-full"
                                style={{ backgroundColor: accentColor }}
                              />
                            </div>
                          )}
                          <p className="text-xs font-semibold">{item.label}</p>
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Sub-pane: Accent Palette */}
                {styleSubTab === 'color' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--sf-text)]">
                        Accent Palette
                      </span>
                      <button
                        type="button"
                        id="mobile-auto-color-toggle"
                        onClick={() =>
                          onUpdateConfig({ useAutoAccent: !config.useAutoAccent })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors"
                        style={
                          config.useAutoAccent
                            ? {
                                backgroundColor: 'var(--sf-badge-amber-bg)',
                                color: 'var(--sf-badge-amber-text)',
                                borderColor: 'var(--sf-badge-amber-border)',
                              }
                            : {
                                backgroundColor: 'var(--sf-subtle)',
                                color: 'var(--sf-text-secondary)',
                                borderColor: 'var(--sf-border)',
                              }
                        }
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Auto from Photo</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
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
                            aria-label={`Select accent color ${hex}`}
                            onClick={() =>
                              onUpdateConfig({
                                useAutoAccent: false,
                                manualAccent: hex,
                              })
                            }
                            className={`w-9 h-9 rounded-full transition-transform active:scale-95 ${
                              selected || isAutoMatch
                                ? 'ring-2 ring-[var(--sf-text)] ring-offset-2 ring-offset-[var(--sf-panel)]'
                                : 'ring-1 ring-[var(--sf-border-strong)]'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        )
                      })}

                      <label
                        title="Pick custom accent color"
                        className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--sf-surface-alt)] border border-[var(--sf-border)] text-xs text-[var(--sf-text)] cursor-pointer"
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/20"
                          style={{ backgroundColor: accentColor }}
                        />
                        <span className="font-mono-tabular text-[11px]">Pick</span>
                        <input
                          id="mobile-custom-color-input"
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
                )}
              </div>
            )}

            {/* TAB: LYRICS */}
            {activeTab === 'lyrics' && (
              <LyricsPanel
                compact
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
            )}

            {/* TAB: TEXT */}
            {activeTab === 'text' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--sf-text)]">
                    Show Song Title &amp; Artist
                  </span>
                  <button
                    type="button"
                    id="mobile-toggle-track-text-btn"
                    role="switch"
                    aria-checked={config.showTrackText}
                    aria-label="Toggle song title and artist"
                    onClick={() =>
                      onUpdateConfig({ showTrackText: !config.showTrackText })
                    }
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                      config.showTrackText
                        ? 'bg-amber-500'
                        : 'bg-[var(--sf-subtle-hover)]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                        config.showTrackText ? 'translate-x-4.5' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {config.showTrackText ? (
                  <div className="space-y-2">
                    <input
                      id="mobile-track-title-input"
                      type="text"
                      value={config.title}
                      onChange={(e) => onUpdateConfig({ title: e.target.value })}
                      placeholder="Song title"
                      maxLength={60}
                      className="w-full px-3 py-2.5 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)] text-sm text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:outline-none focus:border-[var(--sf-border-strong)]"
                    />
                    <input
                      id="mobile-track-artist-input"
                      type="text"
                      value={config.artist}
                      onChange={(e) => onUpdateConfig({ artist: e.target.value })}
                      placeholder="Artist name"
                      maxLength={60}
                      className="w-full px-3 py-2.5 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)] text-sm text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:outline-none focus:border-[var(--sf-border-strong)]"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-[var(--sf-text-muted)]">
                    Track metadata hidden — artwork and visualizer take center stage.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fixed Native Bottom Tool Dock (Thumb Zone) */}
      <nav
        aria-label="Mobile editing tools"
        className="relative z-30 shrink-0 border-t border-[var(--sf-border)] bg-[var(--sf-header)] backdrop-blur-md px-2 pt-1.5 pb-dock-safe"
      >
        <div className="grid grid-cols-5 gap-1">
          {DOCK_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                id={`mobile-dock-${id}`}
                aria-pressed={active}
                onClick={() => onChangeTab(active ? null : id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                    : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
