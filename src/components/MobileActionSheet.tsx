import React, { useEffect } from 'react'
import {
  BookOpen,
  Info,
  Monitor,
  Moon,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
  X,
} from 'lucide-react'
import type { ThemePreference } from '../lib/theme'

interface MobileActionSheetProps {
  isOpen: boolean
  themePreference: ThemePreference
  fps: 30 | 60
  rememberSettings: boolean
  hasMedia: boolean
  isLoadingDemo: boolean
  canInstallPwa: boolean
  onClose: () => void
  onOpenSettings: () => void
  onCycleTheme: () => void
  onLoadDemo: () => void
  onInstallPwa: () => void
  onOpenAbout: () => void
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
}

export const MobileActionSheet: React.FC<MobileActionSheetProps> = ({
  isOpen,
  themePreference,
  fps,
  rememberSettings,
  hasMedia,
  isLoadingDemo,
  canInstallPwa,
  onClose,
  onOpenSettings,
  onCycleTheme,
  onLoadDemo,
  onInstallPwa,
  onOpenAbout,
}) => {
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const ThemeIcon =
    themePreference === 'light'
      ? Sun
      : themePreference === 'dark'
        ? Moon
        : Monitor

  return (
    <div
      id="mobile-more-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="More SoundFrame studio options"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end lg:hidden"
    >
      <div className="w-full rounded-t-2xl border-t border-[var(--sf-border)] bg-[var(--sf-panel)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2 shadow-2xl">
        {/* Grabber Handle */}
        <div className="flex justify-center pb-1">
          <div className="w-9 h-1 rounded-full bg-[var(--sf-handle)]" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between pb-2 border-b border-[var(--sf-border)]">
          <div className="flex items-center gap-2">
            <img
              src="./favicon.svg"
              alt="SoundFrame logo"
              className="w-6 h-6 rounded-md"
            />
            <span className="text-xs font-bold text-[var(--sf-text)]">
              SoundFrame {__APP_VERSION__}
            </span>
          </div>
          <button
            type="button"
            id="mobile-more-close"
            onClick={onClose}
            aria-label="Close options"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)]"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Menu Rows */}
        <div className="space-y-1.5 pt-0.5">
          <button
            type="button"
            id="mobile-menu-settings"
            onClick={() => {
              onClose()
              onOpenSettings()
            }}
            className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="w-4 h-4 text-[var(--sf-text-secondary)]" />
              <span>Studio Settings &amp; Defaults</span>
            </span>
            <span className="font-mono-tabular text-[11px] text-[var(--sf-text-muted)]">
              {fps} fps · {rememberSettings ? 'Remembered' : 'Default'}
            </span>
          </button>

          <button
            type="button"
            id="mobile-menu-theme"
            onClick={onCycleTheme}
            className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <ThemeIcon className="w-4 h-4 text-[var(--sf-text-secondary)]" />
              <span>Switch Appearance</span>
            </span>
            <span className="text-[11px] text-[var(--sf-text-secondary)]">
              {THEME_LABELS[themePreference]}
            </span>
          </button>

          <button
            type="button"
            id="mobile-menu-demo"
            disabled={isLoadingDemo}
            onClick={() => {
              onClose()
              onLoadDemo()
            }}
            className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition-colors disabled:opacity-50"
          >
            <span className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                {isLoadingDemo
                  ? 'Loading Demo…'
                  : hasMedia
                    ? 'Reload Demo Track'
                    : 'Try Demo Track'}
              </span>
            </span>
            <span className="text-[11px] font-medium text-amber-500">Ready</span>
          </button>

          {canInstallPwa && (
            <button
              type="button"
              id="mobile-menu-install"
              onClick={() => {
                onClose()
                onInstallPwa()
              }}
              className="w-full flex items-center justify-between px-3.5 py-3 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-[var(--sf-text-secondary)]" />
                <span>Install Offline PWA</span>
              </span>
              <span className="text-[11px] text-[var(--sf-text-muted)]">
                Home Screen
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <a
              id="mobile-menu-docs"
              href="./docs/"
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--sf-text-secondary)]" />
              <span>Docs</span>
            </a>

            <button
              type="button"
              id="mobile-menu-about"
              onClick={() => {
                onClose()
                onOpenAbout()
              }}
              className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--sf-surface-alt)] hover:bg-[var(--sf-surface-hover)] border border-[var(--sf-border)] text-xs font-medium text-[var(--sf-text)] transition-colors"
            >
              <Info className="w-3.5 h-3.5 text-[var(--sf-text-secondary)]" />
              <span>About &amp; Issues</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
