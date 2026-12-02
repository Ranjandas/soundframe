import type {
  AspectRatioId,
  LyricFontStyle,
  LyricStyle,
  ProjectConfig,
  TemplateId,
  TimestampMode,
  VisualizerStyle,
} from '../types'

export type DefaultClipLength = 15 | 30 | 60 | 'full'

export interface UserPreferences {
  rememberSettings: boolean
  defaultArtist: string
  defaultClipLength: DefaultClipLength
  defaultFadeIn: number
  defaultFadeOut: number
  aspectRatio: AspectRatioId
  template: TemplateId
  visualizerStyle: VisualizerStyle
  useAutoAccent: boolean
  manualAccent: string
  showTrackText: boolean
  timestampMode: TimestampMode
  fps: 30 | 60
  lyricsStyle: LyricStyle
  lyricsFontStyle: LyricFontStyle
  lyricsFontScale: number
}

const STORAGE_KEY = 'soundframe-preferences-v1'

export const FACTORY_PREFERENCES: UserPreferences = {
  rememberSettings: true,
  defaultArtist: '',
  defaultClipLength: 30,
  defaultFadeIn: 0,
  defaultFadeOut: 1,
  aspectRatio: '4:5',
  template: 'streaming',
  visualizerStyle: 'bars',
  useAutoAccent: true,
  manualAccent: '#f59e0b',
  showTrackText: true,
  timestampMode: 'clip',
  fps: 30,
  lyricsStyle: 'line-focus',
  lyricsFontStyle: 'sans',
  lyricsFontScale: 1.0,
}

const VALID_ASPECTS = new Set<AspectRatioId>(['4:5', '1:1', '9:16'])
const VALID_TEMPLATES = new Set<TemplateId>([
  'streaming',
  'glass-dock',
  'glass-cover',
  'lyrics-hero',
])
const VALID_VISUALIZERS = new Set<VisualizerStyle>(['bars', 'mirrored', 'pill'])
const VALID_TIMESTAMPS = new Set<TimestampMode>(['clip', 'track'])
const VALID_LYRIC_STYLES = new Set<LyricStyle>([
  'line-focus',
  'word-reveal',
  'subtitle',
  'paragraph',
])
const VALID_LYRIC_FONTS = new Set<LyricFontStyle>(['sans', 'serif'])
const VALID_CLIP_LENGTHS = new Set<DefaultClipLength>([15, 30, 60, 'full'])

export function loadUserPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...FACTORY_PREFERENCES }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>

    return {
      rememberSettings:
        typeof parsed.rememberSettings === 'boolean'
          ? parsed.rememberSettings
          : FACTORY_PREFERENCES.rememberSettings,
      defaultArtist:
        typeof parsed.defaultArtist === 'string'
          ? parsed.defaultArtist.slice(0, 60)
          : FACTORY_PREFERENCES.defaultArtist,
      defaultClipLength: VALID_CLIP_LENGTHS.has(
        parsed.defaultClipLength as DefaultClipLength,
      )
        ? (parsed.defaultClipLength as DefaultClipLength)
        : FACTORY_PREFERENCES.defaultClipLength,
      defaultFadeIn:
        typeof parsed.defaultFadeIn === 'number' &&
        parsed.defaultFadeIn >= 0 &&
        parsed.defaultFadeIn <= 3
          ? parsed.defaultFadeIn
          : FACTORY_PREFERENCES.defaultFadeIn,
      defaultFadeOut:
        typeof parsed.defaultFadeOut === 'number' &&
        parsed.defaultFadeOut >= 0 &&
        parsed.defaultFadeOut <= 3
          ? parsed.defaultFadeOut
          : FACTORY_PREFERENCES.defaultFadeOut,
      aspectRatio: VALID_ASPECTS.has(parsed.aspectRatio as AspectRatioId)
        ? (parsed.aspectRatio as AspectRatioId)
        : FACTORY_PREFERENCES.aspectRatio,
      template: VALID_TEMPLATES.has(parsed.template as TemplateId)
        ? (parsed.template as TemplateId)
        : FACTORY_PREFERENCES.template,
      visualizerStyle: VALID_VISUALIZERS.has(
        parsed.visualizerStyle as VisualizerStyle,
      )
        ? (parsed.visualizerStyle as VisualizerStyle)
        : FACTORY_PREFERENCES.visualizerStyle,
      useAutoAccent:
        typeof parsed.useAutoAccent === 'boolean'
          ? parsed.useAutoAccent
          : FACTORY_PREFERENCES.useAutoAccent,
      manualAccent:
        typeof parsed.manualAccent === 'string' &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.manualAccent)
          ? parsed.manualAccent
          : FACTORY_PREFERENCES.manualAccent,
      showTrackText:
        typeof parsed.showTrackText === 'boolean'
          ? parsed.showTrackText
          : FACTORY_PREFERENCES.showTrackText,
      timestampMode: VALID_TIMESTAMPS.has(parsed.timestampMode as TimestampMode)
        ? (parsed.timestampMode as TimestampMode)
        : FACTORY_PREFERENCES.timestampMode,
      fps: parsed.fps === 60 ? 60 : 30,
      lyricsStyle: VALID_LYRIC_STYLES.has(parsed.lyricsStyle as LyricStyle)
        ? (parsed.lyricsStyle as LyricStyle)
        : FACTORY_PREFERENCES.lyricsStyle,
      lyricsFontStyle: VALID_LYRIC_FONTS.has(
        parsed.lyricsFontStyle as LyricFontStyle,
      )
        ? (parsed.lyricsFontStyle as LyricFontStyle)
        : FACTORY_PREFERENCES.lyricsFontStyle,
      lyricsFontScale:
        typeof parsed.lyricsFontScale === 'number' &&
        parsed.lyricsFontScale >= 0.85 &&
        parsed.lyricsFontScale <= 1.25
          ? parsed.lyricsFontScale
          : FACTORY_PREFERENCES.lyricsFontScale,
    }
  } catch {
    return { ...FACTORY_PREFERENCES }
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
  } catch {
    // ignore quota / private-mode storage errors
  }
}

export function clearUserPreferences(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

export function buildInitialProjectConfig(prefs: UserPreferences): ProjectConfig {
  const source = prefs.rememberSettings ? prefs : FACTORY_PREFERENCES
  return {
    aspectRatio: source.aspectRatio,
    template: source.template,
    visualizerStyle: source.visualizerStyle,
    useAutoAccent: source.useAutoAccent,
    manualAccent: source.manualAccent,
    framing: { zoom: 1, offsetX: 0, offsetY: 0 },
    showTrackText: source.showTrackText,
    title: 'Golden Hour Waves',
    artist: prefs.defaultArtist.trim() || 'SoundFrame Studio',
    trimStart: 0,
    trimEnd: 24,
    fadeIn: source.defaultFadeIn,
    fadeOut: source.defaultFadeOut,
    timestampMode: source.timestampMode,
    fps: source.fps,
    lyrics: {
      enabled: false,
      style: source.lyricsStyle,
      fontStyle: source.lyricsFontStyle,
      fontScale: source.lyricsFontScale,
      lines: [],
    },
  }
}

export function extractRememberedPatch(
  config: ProjectConfig,
): Partial<UserPreferences> {
  return {
    aspectRatio: config.aspectRatio,
    template: config.template,
    visualizerStyle: config.visualizerStyle,
    useAutoAccent: config.useAutoAccent,
    manualAccent: config.manualAccent,
    showTrackText: config.showTrackText,
    defaultFadeIn: config.fadeIn,
    defaultFadeOut: config.fadeOut,
    timestampMode: config.timestampMode,
    fps: config.fps,
    lyricsStyle: config.lyrics.style,
    lyricsFontStyle: config.lyrics.fontStyle,
    lyricsFontScale: config.lyrics.fontScale,
  }
}

export function resolveDefaultClipEnd(
  durationSec: number,
  clipLength: DefaultClipLength,
): number {
  if (clipLength === 'full') return durationSec
  return Math.min(durationSec, clipLength)
}
