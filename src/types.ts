export type AspectRatioId = '4:5' | '1:1' | '9:16'

export type TemplateId = 'streaming' | 'glass-dock' | 'glass-cover' | 'lyrics-hero'

export type VisualizerStyle = 'bars' | 'mirrored' | 'pill'

export type TimestampMode = 'clip' | 'track'

export type LyricStyle = 'line-focus' | 'word-reveal' | 'subtitle' | 'paragraph'

export type LyricFontStyle = 'sans' | 'serif'

export interface LyricLine {
  id: string
  /** Track-absolute timestamp in seconds */
  time: number
  text: string
}

export interface LyricsConfig {
  enabled: boolean
  style: LyricStyle
  fontStyle: LyricFontStyle
  /** Scale multiplier from 0.85 to 1.25 */
  fontScale: number
  lines: LyricLine[]
}

export interface AspectPreset {
  id: AspectRatioId
  label: string
  sublabel: string
  width: number
  height: number
}

export const ASPECT_PRESETS: Record<AspectRatioId, AspectPreset> = {
  '4:5': {
    id: '4:5',
    label: '4:5 Feed',
    sublabel: '1080×1350',
    width: 1080,
    height: 1350,
  },
  '1:1': {
    id: '1:1',
    label: '1:1 Square',
    sublabel: '1080×1080',
    width: 1080,
    height: 1080,
  },
  '9:16': {
    id: '9:16',
    label: '9:16 Reels',
    sublabel: '1080×1920',
    width: 1080,
    height: 1920,
  },
}

export interface PhotoFraming {
  /** Scale multiplier from 1.0 to 2.5 */
  zoom: number
  /** Normalized horizontal focal offset from -1 to 1 */
  offsetX: number
  /** Normalized vertical focal offset from -1 to 1 */
  offsetY: number
}

export interface ExtractedPalette {
  accent: string
  backdropTint: string
  swatches: string[]
}

export interface ProjectConfig {
  aspectRatio: AspectRatioId
  template: TemplateId
  visualizerStyle: VisualizerStyle
  useAutoAccent: boolean
  manualAccent: string
  framing: PhotoFraming
  showTrackText: boolean
  title: string
  artist: string
  trimStart: number
  trimEnd: number
  fadeIn: number
  fadeOut: number
  timestampMode: TimestampMode
  fps: 30 | 60
  lyrics: LyricsConfig
}

export interface LoadedAudio {
  fileName: string
  duration: number
  buffer: AudioBuffer
  peaks: number[]
}

export interface LoadedImage {
  fileName: string
  url: string
  image: HTMLImageElement
  width: number
  height: number
  palette: ExtractedPalette
}

export interface ExportResult {
  blob: Blob
  url: string
  fileName: string
  mimeType: string
  durationSec: number
  renderTimeMs: number
  usedFallback: boolean
}
