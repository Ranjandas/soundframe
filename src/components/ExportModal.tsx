import React from 'react'
import { CheckCircle2, Download, Share2, X, AlertTriangle, Loader2 } from 'lucide-react'
import type { ExportProgress } from '../lib/videoExporter'
import type { ExportResult } from '../types'

interface ExportModalProps {
  isOpen: boolean
  isExporting: boolean
  progress: ExportProgress | null
  result: ExportResult | null
  error: string | null
  onCancel: () => void
  onClose: () => void
}

const PHASE_LABELS: Record<ExportProgress['phase'], string> = {
  preparing: 'Preparing audio & canvas…',
  audio: 'Encoding AAC audio track…',
  video: 'Rendering H.264 video frames…',
  muxing: 'Finalizing Instagram MP4…',
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  isExporting,
  progress,
  result,
  error,
  onCancel,
  onClose,
}) => {
  if (!isOpen) return null

  const canWebShareFile =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    result != null

  const handleDownload = () => {
    if (!result) return
    const a = document.createElement('a')
    a.href = result.url
    a.download = result.fileName
    document.body.appendChild(a)
    a.click()
    a.remove()
  }

  const handleShare = async () => {
    if (!result) return
    try {
      const file = new File([result.blob], result.fileName, {
        type: result.mimeType,
      })
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'SoundFrame Instagram Video',
        })
      } else {
        handleDownload()
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      handleDownload()
    }
  }

  const sizeMb = result ? (result.blob.size / (1024 * 1024)).toFixed(1) : '0.0'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="relative w-full max-w-md max-h-[92dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-2xl overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--sf-border)] shrink-0">
          <h2 id="export-modal-title" className="text-sm font-semibold text-[var(--sf-text)]">
            {isExporting
              ? 'Exporting Video'
              : error
                ? 'Export Failed'
                : 'Ready for Instagram'}
          </h2>
          {!isExporting && (
            <button
              type="button"
              id="close-export-modal"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)] transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 pb-safe space-y-5 overflow-y-auto studio-scroll">
          {isExporting && (
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-amber-500 animate-spin shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--sf-text)]">
                    {progress ? PHASE_LABELS[progress.phase] : 'Starting export…'}
                  </p>
                  {progress?.currentFrame && progress?.totalFrames && (
                    <p className="text-xs font-mono-tabular text-[var(--sf-text-secondary)] mt-0.5">
                      Frame {progress.currentFrame} / {progress.totalFrames}
                    </p>
                  )}
                </div>
                <span className="text-sm font-mono-tabular font-semibold text-[var(--sf-text)]">
                  {progress?.percent ?? 0}%
                </span>
              </div>

              <div className="h-2 w-full rounded-full bg-[var(--sf-subtle-hover)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all duration-150"
                  style={{ width: `${progress?.percent ?? 2}%` }}
                />
              </div>

              <p className="text-xs text-[var(--sf-text-muted)]">
                Rendering locally on your device — no files leave your browser.
              </p>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  id="cancel-export-btn"
                  onClick={onCancel}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] hover:bg-[var(--sf-subtle-hover)] text-[var(--sf-text)] transition-colors"
                >
                  Cancel Export
                </button>
              </div>
            </div>
          )}

          {error && !isExporting && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-200">
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed">{error}</p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)]"
                >
                  Back to Editor
                </button>
              </div>
            </div>
          )}

          {result && !isExporting && !error && (
            <div className="space-y-4">
              <div className="rounded-xl overflow-hidden bg-black border border-[var(--sf-border)] flex items-center justify-center max-h-[42dvh]">
                <video
                  src={result.url}
                  controls
                  playsInline
                  loop
                  className="max-h-[42dvh] w-auto object-contain"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-[var(--sf-text-secondary)] px-1">
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  {result.mimeType.includes('mp4') ? 'H.264 MP4 Ready' : 'WebM Ready'}
                </span>
                <span className="font-mono-tabular">
                  {sizeMb} MB · {(result.renderTimeMs / 1000).toFixed(1)}s render
                </span>
              </div>

              {result.usedFallback && !result.mimeType.includes('mp4') && (
                <p
                  className="text-[11px] rounded-lg px-3 py-2 border"
                  style={{
                    backgroundColor: 'var(--sf-badge-amber-bg)',
                    color: 'var(--sf-badge-amber-text)',
                    borderColor: 'var(--sf-badge-amber-border)',
                  }}
                >
                  Your browser lacked WebCodecs H.264 encoding, so this exported as WebM. For direct Instagram MP4 export, open SoundFrame in Chrome, Edge, or Safari.
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  id="download-video-btn"
                  onClick={handleDownload}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] font-semibold text-sm hover:bg-[var(--sf-cta-hover)] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download MP4
                </button>

                {canWebShareFile && (
                  <button
                    type="button"
                    id="share-video-btn"
                    onClick={handleShare}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--sf-subtle)] text-[var(--sf-text)] font-medium text-sm hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    Share / Save
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
