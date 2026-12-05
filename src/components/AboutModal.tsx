import React, { useEffect } from 'react'
import { BookOpen, Bug, ExternalLink, ShieldCheck, X } from 'lucide-react'

interface AboutModalProps {
  isOpen: boolean
  onClose: () => void
}

const REPO_URL = 'https://github.com/Ranjandas/soundframe'
const ISSUES_URL = `${REPO_URL}/issues/new`

function formatReleaseDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto studio-scroll rounded-t-2xl sm:rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--sf-border)]">
          <h2 id="about-modal-title" className="text-sm font-semibold text-[var(--sf-text)]">
            About SoundFrame
          </h2>
          <button
            type="button"
            id="close-about-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)] transition-colors"
            aria-label="Close about dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Identity */}
          <div className="flex items-start gap-3.5">
            <img
              src="./favicon.svg"
              alt="SoundFrame logo"
              className="w-12 h-12 rounded-xl shadow-md shrink-0"
            />
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold tracking-tight text-[var(--sf-text)]">
                  SoundFrame
                </h3>
                <span
                  className="font-mono-tabular text-[11px] font-medium px-2 py-0.5 rounded-md border"
                  style={{
                    backgroundColor: 'var(--sf-badge-amber-bg)',
                    color: 'var(--sf-badge-amber-text)',
                    borderColor: 'var(--sf-badge-amber-border)',
                  }}
                >
                  {__APP_VERSION__}
                </span>
              </div>
              <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                Turn any photo and audio track into an Instagram-ready music player video with real FFT EQ visualizers and synced cover lyrics — rendered 100% locally in your browser.
              </p>
            </div>
          </div>

          {/* Release Metadata */}
          <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)] text-xs">
            <div>
              <p className="text-[11px] text-[var(--sf-text-muted)]">Release Tag</p>
              <p
                id="about-version-value"
                className="font-mono-tabular font-semibold text-[var(--sf-text)] mt-0.5"
              >
                {__APP_VERSION__}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--sf-text-muted)]">Release Date</p>
              <p
                id="about-date-value"
                className="font-mono-tabular font-semibold text-[var(--sf-text)] mt-0.5"
              >
                {formatReleaseDate(__APP_RELEASE_DATE__)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--sf-text-muted)]">Build Commit</p>
              <p className="font-mono-tabular text-[var(--sf-text-secondary)] mt-0.5">
                {__APP_COMMIT__}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--sf-text-muted)]">Privacy</p>
              <p className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Offline PWA</span>
              </p>
            </div>
          </div>

          {/* Links & Actions */}
          <div className="space-y-2">
            <a
              id="about-report-issue-link"
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] font-semibold text-xs hover:bg-[var(--sf-cta-hover)] transition-colors"
            >
              <Bug className="w-3.5 h-3.5" />
              <span>Report an Issue on GitHub</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                id="about-docs-link"
                href="./docs/"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] text-xs font-medium transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Documentation</span>
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] text-xs font-medium transition-colors"
              >
                <span>GitHub Repo</span>
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
