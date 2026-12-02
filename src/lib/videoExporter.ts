import { ArrayBufferTarget, Muxer } from 'mp4-muxer'
import { createBlurredBackdrop, renderVideoFrame } from './canvasRenderer'
import { computeFadeGain, computeSpectrumAtTime } from './fft'
import { ensureScriptFontsLoaded } from './lyricsUtils'
import { ASPECT_PRESETS, type ExportResult, type ProjectConfig } from '../types'

export interface ExportProgress {
  phase: 'preparing' | 'audio' | 'video' | 'muxing'
  percent: number
  currentFrame?: number
  totalFrames?: number
}

export interface ExportOptions {
  config: ProjectConfig
  audioBuffer: AudioBuffer
  image: HTMLImageElement
  accentColor: string
  backdropTint: string
  outputBaseName: string
  signal?: AbortSignal
  onProgress?: (p: ExportProgress) => void
}

/**
 * Checks whether the current browser supports offline WebCodecs H.264 + AAC encoding.
 */
async function probeWebCodecsSupport(width: number, height: number, fps: number, sampleRate: number) {
  if (
    typeof VideoEncoder === 'undefined' ||
    typeof AudioEncoder === 'undefined' ||
    typeof VideoFrame === 'undefined' ||
    typeof AudioData === 'undefined'
  ) {
    return null
  }

  // Try High -> Main -> Baseline H.264 profiles (Level 4.0 / 4.2 supports 1080×1920@60fps)
  const videoCandidates = [
    'avc1.64002a', // High Profile Level 4.2
    'avc1.640028', // High Profile Level 4.0
    'avc1.4d002a', // Main Profile Level 4.2
    'avc1.420028', // Baseline Profile Level 4.0
    'avc1.42001f', // Baseline Level 3.1
  ]

  let chosenVideoCodec: string | null = null
  for (const codec of videoCandidates) {
    try {
      const res = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate: 8_000_000,
        framerate: fps,
      })
      if (res.supported) {
        chosenVideoCodec = codec
        break
      }
    } catch {
      // try next candidate
    }
  }

  if (!chosenVideoCodec) return null

  // Probe AAC-LC audio encoding (prefer 48000 Hz or 44100 Hz)
  const targetSampleRate = sampleRate === 44100 ? 44100 : 48000
  let chosenAudioSupported = false
  try {
    const res = await AudioEncoder.isConfigSupported({
      codec: 'mp4a.40.2',
      numberOfChannels: 2,
      sampleRate: targetSampleRate,
      bitrate: 192_000,
    })
    chosenAudioSupported = Boolean(res.supported)
  } catch {
    chosenAudioSupported = false
  }

  if (!chosenAudioSupported) return null

  return {
    videoCodec: chosenVideoCodec,
    audioSampleRate: targetSampleRate,
  }
}

/**
 * Resamples (if needed), trims, and applies smooth cosine fade-in / fade-out to an AudioBuffer
 * using OfflineAudioContext for crystal-clear audio quality.
 */
async function renderTrimmedAudioBuffer(
  source: AudioBuffer,
  trimStart: number,
  trimEnd: number,
  fadeIn: number,
  fadeOut: number,
  targetSampleRate: number,
): Promise<AudioBuffer> {
  const clipDuration = Math.max(0.5, trimEnd - trimStart)
  const totalFrames = Math.ceil(clipDuration * targetSampleRate)
  const offline = new OfflineAudioContext(2, totalFrames, targetSampleRate)

  const srcNode = offline.createBufferSource()
  srcNode.buffer = source
  srcNode.connect(offline.destination)
  srcNode.start(0, trimStart, clipDuration)

  const rendered = await offline.startRendering()

  // Apply exact sample-level cosine fade-in and fade-out
  const ch0 = rendered.getChannelData(0)
  const ch1 = rendered.getChannelData(1)
  const len = rendered.length
  const fadeInSamples = Math.min(len, Math.floor(fadeIn * targetSampleRate))
  const fadeOutSamples = Math.min(len, Math.floor(fadeOut * targetSampleRate))

  for (let i = 0; i < fadeInSamples; i++) {
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeInSamples)
    ch0[i] *= g
    ch1[i] *= g
  }
  for (let i = 0; i < fadeOutSamples; i++) {
    const idx = len - 1 - i
    const g = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeOutSamples)
    ch0[idx] *= g
    ch1[idx] *= g
  }

  return rendered
}

/**
 * Exports an Instagram-ready MP4 (H.264 + AAC, fastStart moov atom) offline using WebCodecs + mp4-muxer.
 * Automatically falls back to MediaRecorder if WebCodecs is unavailable in the browser.
 */
export async function exportMusicVideo(options: ExportOptions): Promise<ExportResult> {
  const { config, audioBuffer, image, accentColor, backdropTint, outputBaseName, signal, onProgress } =
    options

  const startMs = performance.now()
  const preset = ASPECT_PRESETS[config.aspectRatio]
  const W = preset.width
  const H = preset.height
  const fps = config.fps
  const clipDuration = Math.max(0.5, config.trimEnd - config.trimStart)

  onProgress?.({ phase: 'preparing', percent: 2 })

  if (config.lyrics.enabled && config.lyrics.lines.length > 0) {
    await ensureScriptFontsLoaded(config.lyrics.lines, config.lyrics.fontStyle)
  }

  const codecs = await probeWebCodecsSupport(W, H, fps, audioBuffer.sampleRate)
  if (!codecs) {
    return exportWithMediaRecorderFallback(options, startMs)
  }

  // 1. Prepare trimmed + faded stereo audio at target sample rate
  const trimmedAudio = await renderTrimmedAudioBuffer(
    audioBuffer,
    config.trimStart,
    config.trimEnd,
    config.fadeIn,
    config.fadeOut,
    codecs.audioSampleRate,
  )

  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError')

  const target = new ArrayBufferTarget()
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width: W,
      height: H,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 2,
      sampleRate: codecs.audioSampleRate,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  })

  let encoderError: Error | null = null

  // 2. Encode audio track via WebCodecs AudioEncoder (AAC-LC)
  onProgress?.({ phase: 'audio', percent: 8 })
  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err))
    },
  })

  audioEncoder.configure({
    codec: 'mp4a.40.2',
    numberOfChannels: 2,
    sampleRate: codecs.audioSampleRate,
    bitrate: 192_000,
  })

  const ch0 = trimmedAudio.getChannelData(0)
  const ch1 = trimmedAudio.getChannelData(1)
  const chunkFrames = 4096

  for (let offset = 0; offset < trimmedAudio.length; offset += chunkFrames) {
    if (signal?.aborted) {
      audioEncoder.close()
      throw new DOMException('Export cancelled', 'AbortError')
    }
    if (encoderError) throw encoderError

    const frameCount = Math.min(chunkFrames, trimmedAudio.length - offset)
    const planar = new Float32Array(frameCount * 2)
    planar.set(ch0.subarray(offset, offset + frameCount), 0)
    planar.set(ch1.subarray(offset, offset + frameCount), frameCount)

    const timestampUs = Math.round((offset / codecs.audioSampleRate) * 1_000_000)
    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate: codecs.audioSampleRate,
      numberOfFrames: frameCount,
      numberOfChannels: 2,
      timestamp: timestampUs,
      data: planar,
    })

    audioEncoder.encode(audioData)
    audioData.close()

    if (audioEncoder.encodeQueueSize > 16) {
      await new Promise((r) => setTimeout(r, 0))
    }
  }

  await audioEncoder.flush()
  audioEncoder.close()
  if (encoderError) throw encoderError

  // 3. Render & encode video frames deterministically via Canvas + VideoEncoder (H.264)
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { alpha: false })!
  const blurredBackdrop = createBlurredBackdrop(image, W, H, backdropTint)

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err))
    },
  })

  videoEncoder.configure({
    codec: codecs.videoCodec,
    width: W,
    height: H,
    bitrate: 8_000_000,
    framerate: fps,
    avc: { format: 'avc' },
  })

  const totalFrames = Math.ceil(clipDuration * fps)
  const frameDurationUs = Math.round(1_000_000 / fps)
  const keyFrameInterval = fps * 2 // Keyframe every 2 seconds (Instagram recommendation)
  const bars = new Float32Array(44)

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (signal?.aborted) {
      videoEncoder.close()
      throw new DOMException('Export cancelled', 'AbortError')
    }
    if (encoderError) throw encoderError

    // Backpressure management to keep memory lean on mobile devices
    while (videoEncoder.encodeQueueSize > 8) {
      await new Promise((r) => setTimeout(r, 4))
      if (signal?.aborted) {
        videoEncoder.close()
        throw new DOMException('Export cancelled', 'AbortError')
      }
    }

    const clipElapsed = Math.min(clipDuration, frameIdx / fps)
    const audioTime = config.trimStart + clipElapsed
    const fadeGain = computeFadeGain(clipElapsed, clipDuration, config.fadeIn, config.fadeOut)

    computeSpectrumAtTime(audioBuffer, audioTime, 44, bars, fadeGain)

    renderVideoFrame({
      ctx,
      config,
      image,
      blurredBackdrop,
      accentColor,
      backdropTint,
      bars,
      clipElapsed,
      clipDuration,
      isPlaying: true,
    })

    const timestampUs = Math.round((frameIdx / fps) * 1_000_000)
    const videoFrame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: frameDurationUs,
    })

    videoEncoder.encode(videoFrame, { keyFrame: frameIdx % keyFrameInterval === 0 })
    videoFrame.close()

    if (frameIdx % 4 === 0 || frameIdx === totalFrames - 1) {
      const videoPct = 12 + Math.round(((frameIdx + 1) / totalFrames) * 84)
      onProgress?.({
        phase: 'video',
        percent: Math.min(96, videoPct),
        currentFrame: frameIdx + 1,
        totalFrames,
      })
      // Yield briefly to keep UI responsive & allow Cancel clicks
      await new Promise((r) => setTimeout(r, 0))
    }
  }

  onProgress?.({ phase: 'muxing', percent: 98, currentFrame: totalFrames, totalFrames })
  await videoEncoder.flush()
  videoEncoder.close()
  if (encoderError) throw encoderError

  muxer.finalize()
  const blob = new Blob([target.buffer], { type: 'video/mp4' })
  const url = URL.createObjectURL(blob)

  onProgress?.({ phase: 'muxing', percent: 100, currentFrame: totalFrames, totalFrames })

  return {
    blob,
    url,
    fileName: `${sanitizeFileName(outputBaseName)}.mp4`,
    mimeType: 'video/mp4',
    durationSec: clipDuration,
    renderTimeMs: performance.now() - startMs,
    usedFallback: false,
  }
}

/**
 * Fallback exporter using MediaRecorder (real-time capture) for browsers lacking WebCodecs
 * (e.g., older Firefox). Prefers video/mp4 when supported, otherwise video/webm.
 */
async function exportWithMediaRecorderFallback(
  options: ExportOptions,
  startMs: number,
): Promise<ExportResult> {
  const { config, audioBuffer, image, accentColor, backdropTint, outputBaseName, signal, onProgress } =
    options

  const preset = ASPECT_PRESETS[config.aspectRatio]
  const W = preset.width
  const H = preset.height
  const fps = config.fps
  const clipDuration = Math.max(0.5, config.trimEnd - config.trimStart)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { alpha: false })!
  const blurredBackdrop = createBlurredBackdrop(image, W, H, backdropTint)

  const audioCtx = new AudioContext()
  const trimmedAudio = await renderTrimmedAudioBuffer(
    audioBuffer,
    config.trimStart,
    config.trimEnd,
    config.fadeIn,
    config.fadeOut,
    audioCtx.sampleRate,
  )

  const dest = audioCtx.createMediaStreamDestination()
  const source = audioCtx.createBufferSource()
  source.buffer = trimmedAudio
  source.connect(dest)

  const videoStream = canvas.captureStream(fps)
  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ])

  const mimeCandidates = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ]
  const mimeType =
    mimeCandidates.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) ||
    'video/webm'

  const recorder = new MediaRecorder(combined, {
    mimeType,
    videoBitsPerSecond: 8_000_000,
    audioBitsPerSecond: 192_000,
  })

  const chunks: BlobPart[] = []
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }

  return new Promise<ExportResult>((resolve, reject) => {
    const bars = new Float32Array(44)
    let rafId = 0
    let startTime = 0

    const cleanup = () => {
      cancelAnimationFrame(rafId)
      try {
        source.stop()
      } catch {
        // already stopped
      }
      audioCtx.close().catch(() => {})
    }

    signal?.addEventListener('abort', () => {
      cleanup()
      if (recorder.state !== 'inactive') recorder.stop()
      reject(new DOMException('Export cancelled', 'AbortError'))
    })

    recorder.onstop = () => {
      cleanup()
      if (signal?.aborted) return
      const isMp4 = mimeType.includes('mp4')
      const blob = new Blob(chunks, { type: isMp4 ? 'video/mp4' : 'video/webm' })
      const url = URL.createObjectURL(blob)
      onProgress?.({ phase: 'muxing', percent: 100 })
      resolve({
        blob,
        url,
        fileName: `${sanitizeFileName(outputBaseName)}.${isMp4 ? 'mp4' : 'webm'}`,
        mimeType: blob.type,
        durationSec: clipDuration,
        renderTimeMs: performance.now() - startMs,
        usedFallback: true,
      })
    }

    recorder.onerror = () => {
      cleanup()
      reject(new Error('MediaRecorder failed to encode the video.'))
    }

    const tick = () => {
      if (signal?.aborted) return
      const elapsed = audioCtx.currentTime - startTime
      const clamped = Math.min(clipDuration, Math.max(0, elapsed))
      const fadeGain = computeFadeGain(clamped, clipDuration, config.fadeIn, config.fadeOut)

      computeSpectrumAtTime(audioBuffer, config.trimStart + clamped, 44, bars, fadeGain)
      renderVideoFrame({
        ctx,
        config,
        image,
        blurredBackdrop,
        accentColor,
        backdropTint,
        bars,
        clipElapsed: clamped,
        clipDuration,
        isPlaying: true,
      })

      onProgress?.({
        phase: 'video',
        percent: Math.min(98, Math.round((clamped / clipDuration) * 98)),
      })

      if (elapsed < clipDuration) {
        rafId = requestAnimationFrame(tick)
      } else {
        if (recorder.state !== 'inactive') recorder.stop()
      }
    }

    recorder.start(250)
    startTime = audioCtx.currentTime
    source.start(0)
    tick()
  })
}

function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return cleaned || 'soundframe-post'
}
