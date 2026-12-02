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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-md rounded-2xl bg-[#14161b] border border-white/12 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/8">
          <h2 id="about-modal-title" className="text-sm font-semibold text-zinc-100">
            About SoundFrame
          </h2>
          <button
            type="button"
            id="close-about-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 transition-colors"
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
                <h3 className="text-base font-bold tracking-tight text-zinc-100">
                  SoundFrame
                </h3>
                <span className="font-mono-tabular text-[11px] font-medium px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/25">
                  {__APP_VERSION__}
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Turn any photo and audio track into an Instagram-ready music player video with real FFT EQ visualizers and synced cover lyrics — rendered 100% locally in your browser.
              </p>
            </div>
          </div>

          {/* Release Metadata */}
          <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-[#0e1014] border border-white/8 text-xs">
            <div>
              <p className="text-[11px] text-zinc-500">Release Tag</p>
              <p
                id="about-version-value"
                className="font-mono-tabular font-semibold text-zinc-100 mt-0.5"
              >
                {__APP_VERSION__}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Release Date</p>
              <p
                id="about-date-value"
                className="font-mono-tabular font-semibold text-zinc-100 mt-0.5"
              >
                {formatReleaseDate(__APP_RELEASE_DATE__)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Build Commit</p>
              <p className="font-mono-tabular text-zinc-300 mt-0.5">
                {__APP_COMMIT__}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Privacy</p>
              <p className="inline-flex items-center gap-1 text-emerald-400 font-medium mt-0.5">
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
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-950 font-semibold text-xs hover:bg-white transition-colors"
            >
              <Bug className="w-3.5 h-3.5" />
              <span>Report an Issue on GitHub</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                id="about-docs-link"
                href="./docs/"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12] border border-white/8 text-xs font-medium transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Documentation</span>
              </a>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12] border border-white/8 text-xs font-medium transition-colors"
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
