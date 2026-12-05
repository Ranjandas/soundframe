import React, { useCallback, useEffect, useRef, useState } from 'react'
import { AboutModal } from './components/AboutModal'
import { ExportModal } from './components/ExportModal'
import { InspectorPanel } from './components/InspectorPanel'
import { MobileActionSheet } from './components/MobileActionSheet'
import {
  MobileBottomEditor,
  type MobileEditorTab,
} from './components/MobileBottomEditor'
import { PreviewStage } from './components/PreviewStage'
import { SettingsModal } from './components/SettingsModal'
import { StudioHeader } from './components/StudioHeader'
import { extractPaletteFromImage } from './lib/colorExtract'
import { createDemoAudioBuffer } from './lib/demoAudio'
import { extractWaveformPeaks } from './lib/fft'
import {
  DEMO_LYRICS,
  ensureScriptFontsLoaded,
  parseLyricsInput,
} from './lib/lyricsUtils'
import {
  buildInitialProjectConfig,
  clearUserPreferences,
  extractRememberedPatch,
  FACTORY_PREFERENCES,
  loadUserPreferences,
  resolveDefaultClipEnd,
  saveUserPreferences,
  type UserPreferences,
} from './lib/preferences'
import { useThemePreference } from './lib/theme'
import { exportMusicVideo, type ExportProgress } from './lib/videoExporter'
import type {
  ExportResult,
  LoadedAudio,
  LoadedImage,
  LyricsConfig,
  ProjectConfig,
} from './types'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function cleanTitleFromFilename(filename: string): string {
  return filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export default function App() {
  const {
    preference: themePreference,
    setPreference: setThemePreference,
    cycleTheme,
  } = useThemePreference()
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    loadUserPreferences(),
  )
  const [config, setConfig] = useState<ProjectConfig>(() =>
    buildInitialProjectConfig(loadUserPreferences()),
  )
  const [audio, setAudio] = useState<LoadedAudio | null>(null)
  const [image, setImage] = useState<LoadedImage | null>(null)
  const [isDecodingAudio, setIsDecodingAudio] = useState(false)
  const [isLoadingDemo, setIsLoadingDemo] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const [toastError, setToastError] = useState<string | null>(null)

  // Lyrics Tap-to-Sync state
  const [isSyncMode, setIsSyncMode] = useState(false)
  const [syncIndex, setSyncIndex] = useState(0)
  const syncOrderIdsRef = useRef<string[]>([])
  const syncPrevTimesRef = useRef<Array<{ id: string; prevTime: number }>>([])

  // Live playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [displayTime, setDisplayTime] = useState(0)
  const playbackTimeRef = useRef(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null)
  const gainNodeRef = useRef<GainNode | null>(null)
  const playStartCtxTimeRef = useRef(0)
  const playStartOffsetRef = useRef(0)

  // Export, Settings, About & Mobile sheets
  const [aboutOpen, setAboutOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const [mobileTab, setMobileTab] = useState<MobileEditorTab | null>('media')
  const [exportOpen, setExportOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null)
  const [exportResult, setExportResult] = useState<ExportResult | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const exportAbortRef = useRef<AbortController | null>(null)

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstallPwa = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  const isPlayingRef = useRef(false)
  const latestConfigRef = useRef<ProjectConfig>(config)

  useEffect(() => {
    latestConfigRef.current = config
  }, [config])

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  const getAudioContext = useCallback(() => {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioContext()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {})
    }
    return audioCtxRef.current
  }, [])

  const stopPlaybackNode = useCallback(() => {
    isPlayingRef.current = false
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null
        sourceNodeRef.current.stop()
        sourceNodeRef.current.disconnect()
      } catch {
        // already stopped
      }
      sourceNodeRef.current = null
    }
    if (gainNodeRef.current) {
      try {
        gainNodeRef.current.gain.cancelScheduledValues(0)
        gainNodeRef.current.disconnect()
      } catch {
        // ignore
      }
      gainNodeRef.current = null
    }
  }, [])

  const startPlaybackFrom = useCallback(
    function playSegment(
      trackTime: number,
      targetAudio: LoadedAudio,
      cfg: ProjectConfig,
    ) {
      stopPlaybackNode()
      const ctx = getAudioContext()
      const clipDuration = Math.max(0.5, cfg.trimEnd - cfg.trimStart)
      const safeStart = Math.max(
        cfg.trimStart,
        Math.min(cfg.trimEnd - 0.05, trackTime),
      )
      const remaining = Math.max(0.05, cfg.trimEnd - safeStart)

      const src = ctx.createBufferSource()
      src.buffer = targetAudio.buffer

      const gain = ctx.createGain()
      const now = ctx.currentTime
      const clipElapsedAtStart = Math.max(0, safeStart - cfg.trimStart)

      // Schedule fade-in / fade-out envelope matching exported MP4
      const effFadeIn = Math.min(cfg.fadeIn, clipDuration * 0.45)
      const effFadeOut = Math.min(cfg.fadeOut, clipDuration * 0.45)

      gain.gain.cancelScheduledValues(now)
      if (effFadeIn > 0 && clipElapsedAtStart < effFadeIn) {
        const initRatio = Math.max(0.0001, clipElapsedAtStart / effFadeIn)
        gain.gain.setValueAtTime(initRatio, now)
        gain.gain.linearRampToValueAtTime(1, now + (effFadeIn - clipElapsedAtStart))
      } else {
        gain.gain.setValueAtTime(1, now)
      }

      if (effFadeOut > 0) {
        const fadeOutStartInClip = clipDuration - effFadeOut
        const fadeOutStartRel = fadeOutStartInClip - clipElapsedAtStart
        if (fadeOutStartRel >= 0 && fadeOutStartRel < remaining) {
          gain.gain.setValueAtTime(1, now + fadeOutStartRel)
          gain.gain.linearRampToValueAtTime(0.0001, now + remaining)
        } else if (fadeOutStartRel < 0 && remaining > 0.02) {
          const alreadyRatio = Math.max(0.0001, remaining / effFadeOut)
          gain.gain.setValueAtTime(alreadyRatio, now)
          gain.gain.linearRampToValueAtTime(0.0001, now + remaining)
        }
      }

      src.connect(gain)
      gain.connect(ctx.destination)

      playStartCtxTimeRef.current = now
      playStartOffsetRef.current = safeStart
      playbackTimeRef.current = safeStart
      setDisplayTime(safeStart)

      sourceNodeRef.current = src
      gainNodeRef.current = gain
      isPlayingRef.current = true

      // Backup loop trigger if requestAnimationFrame was throttled (e.g. background tab)
      src.onended = () => {
        if (sourceNodeRef.current === src && isPlayingRef.current) {
          const currentCfg = latestConfigRef.current
          playSegment(currentCfg.trimStart, targetAudio, currentCfg)
        }
      }

      src.start(now, safeStart, remaining)
      setIsPlaying(true)
    },
    [getAudioContext, stopPlaybackNode],
  )

  // Keep playbackTimeRef & displayTime ticking smoothly and looping within [trimStart, trimEnd]
  useEffect(() => {
    if (!isPlaying || !audio) return
    let rafId = 0
    let lastUiSync = 0

    const tick = (nowMs: number) => {
      const ctx = audioCtxRef.current
      if (!ctx || !isPlayingRef.current) return

      const cfg = latestConfigRef.current
      const elapsed = Math.max(0, ctx.currentTime - playStartCtxTimeRef.current)
      const current = playStartOffsetRef.current + elapsed

      if (current >= cfg.trimEnd - 0.02) {
        // Seamless loop back to clip start and continue scheduling rAF!
        startPlaybackFrom(cfg.trimStart, audio, cfg)
        rafId = requestAnimationFrame(tick)
        return
      }

      playbackTimeRef.current = current
      if (nowMs - lastUiSync > 50) {
        setDisplayTime(current)
        lastUiSync = nowMs
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [isPlaying, audio, startPlaybackFrom])

  const handleTogglePlay = useCallback(() => {
    if (!audio) return
    if (isPlaying) {
      isPlayingRef.current = false
      stopPlaybackNode()
      setIsPlaying(false)
    } else {
      const startAt =
        playbackTimeRef.current < config.trimStart ||
        playbackTimeRef.current >= config.trimEnd - 0.15
          ? config.trimStart
          : playbackTimeRef.current
      startPlaybackFrom(startAt, audio, config)
    }
  }, [audio, isPlaying, stopPlaybackNode, startPlaybackFrom, config])

  const handleRestart = useCallback(() => {
    if (!audio) return
    playbackTimeRef.current = config.trimStart
    setDisplayTime(config.trimStart)
    if (isPlaying) {
      startPlaybackFrom(config.trimStart, audio, config)
    }
  }, [audio, config, isPlaying, startPlaybackFrom])

  const handleSeek = useCallback(
    (trackTime: number) => {
      if (!audio) return
      const clamped = Math.max(config.trimStart, Math.min(config.trimEnd, trackTime))
      playbackTimeRef.current = clamped
      setDisplayTime(clamped)
      if (isPlaying) {
        startPlaybackFrom(clamped, audio, config)
      }
    },
    [audio, config, isPlaying, startPlaybackFrom],
  )

  const handleUpdateConfig = useCallback(
    (patch: Partial<ProjectConfig>) => {
      const prev = latestConfigRef.current
      const next = { ...prev, ...patch }
      latestConfigRef.current = next
      setConfig(next)

      const audioTimingChanged =
        patch.trimStart !== undefined ||
        patch.trimEnd !== undefined ||
        patch.fadeIn !== undefined ||
        patch.fadeOut !== undefined

      if (audio && audioTimingChanged) {
        const outOfBounds =
          playbackTimeRef.current < next.trimStart ||
          playbackTimeRef.current >= next.trimEnd - 0.05
        const targetPos = outOfBounds ? next.trimStart : playbackTimeRef.current
        playbackTimeRef.current = targetPos
        setDisplayTime(targetPos)
        if (isPlayingRef.current) {
          startPlaybackFrom(targetPos, audio, next)
        }
      }
    },
    [audio, startPlaybackFrom],
  )

  const loadPhotoFromUrl = useCallback(
    (url: string, fileName: string, shouldRevokePrev = true) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        const palette = extractPaletteFromImage(img)
        setImage((prev) => {
          if (shouldRevokePrev && prev?.url.startsWith('blob:')) {
            URL.revokeObjectURL(prev.url)
          }
          return {
            fileName,
            url,
            image: img,
            width: img.naturalWidth,
            height: img.naturalHeight,
            palette,
          }
        })
        setConfig((prev) => ({
          ...prev,
          framing: { zoom: 1, offsetX: 0, offsetY: 0 },
        }))
        setToastError(null)
      }
      img.onerror = () => {
        setToastError('Could not load that image. Please try a JPG, PNG, or WebP photo.')
      }
      img.src = url
    },
    [],
  )

  const handleUploadPhoto = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file)
      loadPhotoFromUrl(url, file.name, true)
    },
    [loadPhotoFromUrl],
  )

  const handleUploadAudio = useCallback(
    async (file: File) => {
      setIsDecodingAudio(true)
      setToastError(null)
      stopPlaybackNode()
      setIsPlaying(false)
      setIsSyncMode(false)
      setSyncIndex(0)

      try {
        const arrayBuffer = await file.arrayBuffer()
        const ctx = getAudioContext()
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))
        const peaks = extractWaveformPeaks(decoded, 150)

        const loaded: LoadedAudio = {
          fileName: file.name,
          duration: decoded.duration,
          buffer: decoded,
          peaks,
        }
        setAudio(loaded)

        const defaultEnd = resolveDefaultClipEnd(
          decoded.duration,
          preferences.defaultClipLength,
        )
        playbackTimeRef.current = 0
        setDisplayTime(0)

        setConfig((prev) => {
          const next: ProjectConfig = {
            ...prev,
            trimStart: 0,
            trimEnd: defaultEnd,
            fadeIn: preferences.defaultFadeIn,
            fadeOut: preferences.defaultFadeOut,
            title: cleanTitleFromFilename(file.name),
            artist: preferences.defaultArtist.trim(),
            lyrics: {
              ...prev.lyrics,
              lines: [],
            },
          }
          latestConfigRef.current = next
          return next
        })
      } catch {
        setToastError(
          'Could not decode that audio file. Please try MP3, WAV, M4A, or OGG.',
        )
      } finally {
        setIsDecodingAudio(false)
      }
    },
    [
      getAudioContext,
      stopPlaybackNode,
      preferences.defaultClipLength,
      preferences.defaultFadeIn,
      preferences.defaultFadeOut,
      preferences.defaultArtist,
    ],
  )

  // Persist style & export settings automatically when Remember Settings is enabled
  useEffect(() => {
    const merged: UserPreferences = preferences.rememberSettings
      ? { ...preferences, ...extractRememberedPatch(config) }
      : preferences
    saveUserPreferences(merged)
  }, [preferences, config])

  const handleUpdatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => ({ ...prev, ...patch }))

      // Keep active song fades and artist in sync when updated inside Settings
      const configPatch: Partial<ProjectConfig> = {}
      if (patch.defaultFadeIn !== undefined) {
        configPatch.fadeIn = patch.defaultFadeIn
      }
      if (patch.defaultFadeOut !== undefined) {
        configPatch.fadeOut = patch.defaultFadeOut
      }
      if (
        patch.defaultArtist !== undefined &&
        (!config.artist.trim() ||
          config.artist === 'SoundFrame Studio' ||
          config.artist === preferences.defaultArtist)
      ) {
        configPatch.artist = patch.defaultArtist.trim()
      }
      if (Object.keys(configPatch).length > 0) {
        handleUpdateConfig(configPatch)
      }
    },
    [config.artist, preferences.defaultArtist, handleUpdateConfig],
  )

  const handleResetDefaults = useCallback(() => {
    clearUserPreferences()
    setPreferences({ ...FACTORY_PREFERENCES })
    setThemePreference('system')
    setConfig((prev) => {
      const next: ProjectConfig = {
        ...prev,
        aspectRatio: FACTORY_PREFERENCES.aspectRatio,
        template: FACTORY_PREFERENCES.template,
        visualizerStyle: FACTORY_PREFERENCES.visualizerStyle,
        useAutoAccent: FACTORY_PREFERENCES.useAutoAccent,
        manualAccent: FACTORY_PREFERENCES.manualAccent,
        showTrackText: FACTORY_PREFERENCES.showTrackText,
        fadeIn: FACTORY_PREFERENCES.defaultFadeIn,
        fadeOut: FACTORY_PREFERENCES.defaultFadeOut,
        timestampMode: FACTORY_PREFERENCES.timestampMode,
        fps: FACTORY_PREFERENCES.fps,
        lyrics: {
          ...prev.lyrics,
          style: FACTORY_PREFERENCES.lyricsStyle,
          fontStyle: FACTORY_PREFERENCES.lyricsFontStyle,
          fontScale: FACTORY_PREFERENCES.lyricsFontScale,
        },
      }
      latestConfigRef.current = next
      return next
    })
  }, [setThemePreference])

  const handleLoadDemo = useCallback(async () => {
    setIsLoadingDemo(true)
    setToastError(null)
    stopPlaybackNode()
    setIsPlaying(false)

    try {
      // Load real generated analog sunset cover artwork
      loadPhotoFromUrl('./demo-cover.jpg', 'sunset-waves.jpg', true)

      // Synthesize chill 24s lo-fi track completely offline
      const ctx = getAudioContext()
      const demoBuffer = createDemoAudioBuffer(ctx)
      const peaks = extractWaveformPeaks(demoBuffer, 150)
      const demoAudio: LoadedAudio = {
        fileName: 'golden-hour-lofi.wav',
        duration: demoBuffer.duration,
        buffer: demoBuffer,
        peaks,
      }
      setAudio(demoAudio)

      const nextConfig: ProjectConfig = {
        ...config,
        title: 'Golden Hour Waves',
        artist: 'SoundFrame Session',
        trimStart: 0,
        trimEnd: 15,
        fadeIn: 0,
        fadeOut: 1,
        useAutoAccent: true,
        lyrics: {
          ...config.lyrics,
          enabled: true,
          lines: DEMO_LYRICS.map((l) => ({ ...l })),
        },
      }
      latestConfigRef.current = nextConfig
      setConfig(nextConfig)
      setIsSyncMode(false)
      setSyncIndex(0)
      playbackTimeRef.current = 0
      setDisplayTime(0)

      // Auto-start playback so user immediately sees the EQ bars & lyrics groove
      startPlaybackFrom(0, demoAudio, nextConfig)
    } catch {
      setToastError('Could not initialize demo session.')
    } finally {
      setIsLoadingDemo(false)
    }
  }, [config, getAudioContext, loadPhotoFromUrl, startPlaybackFrom, stopPlaybackNode])

  const handleUpdateLyrics = useCallback((patch: Partial<LyricsConfig>) => {
    setConfig((prev) => ({
      ...prev,
      lyrics: { ...prev.lyrics, ...patch },
    }))
    if (patch.enabled === false) {
      setIsSyncMode(false)
    }
  }, [])

  // Dynamically load & cache matching regional/serif Google Fonts when lyrics change
  useEffect(() => {
    if (!config.lyrics.enabled || config.lyrics.lines.length === 0) return
    ensureScriptFontsLoaded(config.lyrics.lines, config.lyrics.fontStyle).catch(
      () => {},
    )
  }, [config.lyrics.enabled, config.lyrics.lines, config.lyrics.fontStyle])

  const handleToggleSyncMode = useCallback(() => {
    if (!audio) return
    if (isSyncMode) {
      setIsSyncMode(false)
      return
    }
    const sorted = [...config.lyrics.lines].sort((a, b) => a.time - b.time)
    if (sorted.length === 0) return
    syncOrderIdsRef.current = sorted.map((l) => l.id)
    syncPrevTimesRef.current = []
    setConfig((prev) => ({
      ...prev,
      lyrics: { ...prev.lyrics, lines: sorted },
    }))
    setSyncIndex(0)
    setIsSyncMode(true)
    startPlaybackFrom(config.trimStart, audio, config)
  }, [audio, config, isSyncMode, startPlaybackFrom])

  const handleStampSyncLine = useCallback(() => {
    if (!isSyncMode) return
    const order = syncOrderIdsRef.current
    if (syncIndex >= order.length) {
      setIsSyncMode(false)
      return
    }
    const targetId = order[syncIndex]
    const targetLine = config.lyrics.lines.find((l) => l.id === targetId)
    if (!targetLine) {
      setIsSyncMode(false)
      return
    }
    const stampedTime = +Math.max(0, playbackTimeRef.current).toFixed(2)
    syncPrevTimesRef.current.push({
      id: targetLine.id,
      prevTime: targetLine.time,
    })

    setConfig((prev) => ({
      ...prev,
      lyrics: {
        ...prev.lyrics,
        lines: prev.lyrics.lines.map((l) =>
          l.id === targetLine.id ? { ...l, time: stampedTime } : l,
        ),
      },
    }))

    const nextIdx = syncIndex + 1
    setSyncIndex(nextIdx)
    if (nextIdx >= order.length) {
      setIsSyncMode(false)
    }
  }, [config.lyrics.lines, isSyncMode, syncIndex])

  const handleUndoSyncTap = useCallback(() => {
    const last = syncPrevTimesRef.current.pop()
    if (!last) return
    setConfig((prev) => ({
      ...prev,
      lyrics: {
        ...prev.lyrics,
        lines: prev.lyrics.lines.map((l) =>
          l.id === last.id ? { ...l, time: last.prevTime } : l,
        ),
      },
    }))
    setSyncIndex((prev) => Math.max(0, prev - 1))
  }, [])

  // Global drag-and-drop support for effortless workflow (Photo, Audio, or .LRC)
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    for (const file of files) {
      if (file.type.startsWith('image/')) {
        handleUploadPhoto(file)
      } else if (
        file.type.startsWith('audio/') ||
        /\.(mp3|wav|m4a|ogg|flac|aac)$/i.test(file.name)
      ) {
        handleUploadAudio(file)
      } else if (/\.(lrc|txt)$/i.test(file.name)) {
        const text = await file.text()
        const parsed = parseLyricsInput(text, config.trimStart, config.trimEnd)
        if (parsed.length > 0) {
          handleUpdateLyrics({ enabled: true, lines: parsed })
        }
      }
    }
  }

  const accentColor = config.useAutoAccent
    ? (image?.palette.accent ?? '#f59e0b')
    : config.manualAccent
  const backdropTint = image?.palette.backdropTint ?? '#14161d'

  const canExport = Boolean(audio && image)

  const handleStartExport = async () => {
    if (!audio || !image) return
    // Pause preview during offline export to free CPU/Audio resources
    if (isPlaying) {
      stopPlaybackNode()
      setIsPlaying(false)
    }
    setIsSyncMode(false)

    if (exportResult?.url) {
      URL.revokeObjectURL(exportResult.url)
    }

    const abortController = new AbortController()
    exportAbortRef.current = abortController

    setExportResult(null)
    setExportError(null)
    setExportProgress({ phase: 'preparing', percent: 2 })
    setExportOpen(true)
    setIsExporting(true)

    try {
      const result = await exportMusicVideo({
        config,
        audioBuffer: audio.buffer,
        image: image.image,
        accentColor,
        backdropTint,
        outputBaseName:
          config.showTrackText && config.title.trim()
            ? config.title
            : audio.fileName,
        signal: abortController.signal,
        onProgress: (p) => setExportProgress(p),
      })
      setExportResult(result)
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExportOpen(false)
      } else {
        setExportError(
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while rendering the video.',
        )
      }
    } finally {
      setIsExporting(false)
      exportAbortRef.current = null
    }
  }

  const handleCancelExport = () => {
    exportAbortRef.current?.abort()
  }

  // Cleanup object URLs & AudioContext on unmount
  useEffect(() => {
    return () => {
      stopPlaybackNode()
      audioCtxRef.current?.close().catch(() => {})
    }
  }, [stopPlaybackNode])

  const handleChangeMobileTab = useCallback(
    (nextTab: MobileEditorTab | null) => {
      if (nextTab !== 'lyrics' && isSyncMode) {
        setIsSyncMode(false)
      }
      setMobileTab(nextTab)
    },
    [isSyncMode],
  )

  // Spacebar shortcut: stamp next lyric line during Tap-to-Sync, else play/pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        )
      ) {
        if (audio && !exportOpen && !aboutOpen && !settingsOpen && !mobileMoreOpen) {
          e.preventDefault()
          if (isSyncMode) {
            handleStampSyncLine()
          } else {
            handleTogglePlay()
          }
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    audio,
    exportOpen,
    aboutOpen,
    settingsOpen,
    mobileMoreOpen,
    isSyncMode,
    handleStampSyncLine,
    handleTogglePlay,
  ])

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragOver(true)
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false)
      }}
      onDrop={handleDrop}
      className="h-[100dvh] lg:h-screen overflow-hidden flex flex-col bg-[var(--sf-bg)] text-[var(--sf-text)]"
    >
      <StudioHeader
        aspectRatio={config.aspectRatio}
        canExport={canExport}
        isExporting={isExporting}
        isLoadingDemo={isLoadingDemo}
        canInstallPwa={Boolean(installPrompt)}
        themePreference={themePreference}
        onChangeAspect={(aspectRatio) => handleUpdateConfig({ aspectRatio })}
        onCycleTheme={cycleTheme}
        onLoadDemo={handleLoadDemo}
        onInstallPwa={handleInstallPwa}
        onExport={handleStartExport}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenMobileMore={() => setMobileMoreOpen(true)}
      />

      {toastError && (
        <div className="mx-3 mt-2 lg:mx-6 lg:mt-3 px-4 py-2 rounded-xl bg-red-500/12 border border-red-500/25 text-xs text-red-600 dark:text-red-200 flex items-center justify-between shrink-0">
          <span>{toastError}</span>
          <button
            type="button"
            onClick={() => setToastError(null)}
            className="text-red-600 dark:text-red-300 hover:opacity-80 ml-4 font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Responsive Studio Split */}
      <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left / Top: Adaptive Live Canvas Stage */}
        <section
          aria-label="Live video preview"
          className="flex-1 min-h-0 flex items-center justify-center p-2.5 sm:p-4 lg:p-6 overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse at top, var(--sf-stage-glow), transparent 65%)',
          }}
        >
          <PreviewStage
            config={config}
            audio={audio}
            image={image}
            accentColor={accentColor}
            backdropTint={backdropTint}
            isPlaying={isPlaying}
            playbackTimeRef={playbackTimeRef}
            displayTime={displayTime}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onChangeAspect={(aspectRatio) => handleUpdateConfig({ aspectRatio })}
            onChangeFraming={(framing) => handleUpdateConfig({ framing })}
          />
        </section>

        {/* Desktop Right Studio Inspector */}
        <InspectorPanel
          config={config}
          audio={audio}
          image={image}
          accentColor={accentColor}
          displayTime={displayTime}
          isDecodingAudio={isDecodingAudio}
          canExport={canExport}
          isExporting={isExporting}
          isSyncMode={isSyncMode}
          syncIndex={syncIndex}
          onUploadPhoto={handleUploadPhoto}
          onUploadAudio={handleUploadAudio}
          onUpdateConfig={handleUpdateConfig}
          onUpdateLyrics={handleUpdateLyrics}
          onSeek={handleSeek}
          onToggleSyncMode={handleToggleSyncMode}
          onStampSyncLine={handleStampSyncLine}
          onUndoSyncTap={handleUndoSyncTap}
          onOpenSettings={() => setSettingsOpen(true)}
          onExport={handleStartExport}
        />

        {/* Mobile Bottom Tool Sheet + Thumb Dock */}
        <MobileBottomEditor
          activeTab={mobileTab}
          onChangeTab={handleChangeMobileTab}
          config={config}
          audio={audio}
          image={image}
          accentColor={accentColor}
          displayTime={displayTime}
          isDecodingAudio={isDecodingAudio}
          isLoadingDemo={isLoadingDemo}
          isSyncMode={isSyncMode}
          syncIndex={syncIndex}
          onUploadPhoto={handleUploadPhoto}
          onUploadAudio={handleUploadAudio}
          onLoadDemo={handleLoadDemo}
          onUpdateConfig={handleUpdateConfig}
          onUpdateLyrics={handleUpdateLyrics}
          onSeek={handleSeek}
          onToggleSyncMode={handleToggleSyncMode}
          onStampSyncLine={handleStampSyncLine}
          onUndoSyncTap={handleUndoSyncTap}
        />
      </main>

      {/* Full-window Drop Overlay */}
      {isDragOver && (
        <div className="fixed inset-0 z-40 pointer-events-none bg-black/55 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="rounded-2xl border-2 border-dashed border-amber-500/70 bg-[var(--sf-surface)] px-10 py-8 text-center shadow-2xl">
            <p className="text-base font-semibold text-[var(--sf-text)]">
              Drop your photo, audio, or .LRC lyrics file
            </p>
            <p className="text-xs text-[var(--sf-text-secondary)] mt-1">
              Supports JPG, PNG, WebP, MP3, WAV, M4A, OGG, FLAC &amp; .LRC
            </p>
          </div>
        </div>
      )}

      {/* Export Progress & Ready-to-Share Modal */}
      <ExportModal
        isOpen={exportOpen}
        isExporting={isExporting}
        progress={exportProgress}
        result={exportResult}
        error={exportError}
        onCancel={handleCancelExport}
        onClose={() => setExportOpen(false)}
      />

      {/* Studio Settings & Defaults Dialog */}
      <SettingsModal
        isOpen={settingsOpen}
        preferences={preferences}
        themePreference={themePreference}
        timestampMode={config.timestampMode}
        fps={config.fps}
        onUpdatePreferences={handleUpdatePreferences}
        onChangeTheme={setThemePreference}
        onChangeTimestampMode={(timestampMode) =>
          handleUpdateConfig({ timestampMode })
        }
        onChangeFps={(fps) => handleUpdateConfig({ fps })}
        onResetDefaults={handleResetDefaults}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Mobile Overflow Options Sheet */}
      <MobileActionSheet
        isOpen={mobileMoreOpen}
        themePreference={themePreference}
        fps={config.fps}
        rememberSettings={preferences.rememberSettings}
        hasMedia={Boolean(audio || image)}
        isLoadingDemo={isLoadingDemo}
        canInstallPwa={Boolean(installPrompt)}
        onClose={() => setMobileMoreOpen(false)}
        onOpenSettings={() => setSettingsOpen(true)}
        onCycleTheme={cycleTheme}
        onLoadDemo={handleLoadDemo}
        onInstallPwa={handleInstallPwa}
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* About SoundFrame Dialog */}
      <AboutModal isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  )
}
