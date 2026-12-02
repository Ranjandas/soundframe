import React from 'react'
import {
  BookOpen,
  Download,
  Info,
  Monitor,
  Moon,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react'
import type { ThemePreference } from '../lib/theme'

interface StudioHeaderProps {
  canExport: boolean
  isExporting: boolean
  isLoadingDemo: boolean
  canInstallPwa: boolean
  themePreference: ThemePreference
  onCycleTheme: () => void
  onLoadDemo: () => void
  onInstallPwa: () => void
  onExport: () => void
  onOpenAbout: () => void
  onOpenSettings: () => void
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Theme: System (click to switch to Light)',
  light: 'Theme: Light (click to switch to Dark)',
  dark: 'Theme: Dark (click to switch to System)',
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  canExport,
  isExporting,
  isLoadingDemo,
  canInstallPwa,
  themePreference,
  onCycleTheme,
  onLoadDemo,
  onInstallPwa,
  onExport,
  onOpenAbout,
  onOpenSettings,
}) => {
  const ThemeIcon =
    themePreference === 'light'
      ? Sun
      : themePreference === 'dark'
        ? Moon
        : Monitor

  return (
    <header className="sticky top-0 z-30 h-14 px-3.5 sm:px-4 lg:px-6 flex items-center justify-between border-b border-[var(--sf-border)] bg-[var(--sf-header)] backdrop-blur-md">
      {/* Brand + Version / About trigger */}
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="./favicon.svg"
          alt="SoundFrame logo"
          className="w-8 h-8 rounded-lg shadow-sm shrink-0"
        />
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[15px] font-bold tracking-tight text-[var(--sf-text)]">
              SoundFrame
            </h1>
            <button
              type="button"
              id="open-about-btn"
              onClick={onOpenAbout}
              title={`About SoundFrame ${__APP_VERSION__}`}
              aria-label={`About SoundFrame ${__APP_VERSION__}`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-medium bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
            >
              <Info className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">{__APP_VERSION__}</span>
            </button>
          </div>
          <p className="hidden sm:block text-[11px] text-[var(--sf-text-muted)]">
            Instagram Music Video Studio
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <a
          id="header-docs-link"
          href="./docs/"
          title="Open SoundFrame Documentation"
          aria-label="Open SoundFrame Documentation"
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Docs</span>
        </a>

        <button
          type="button"
          id="theme-toggle-btn"
          onClick={onCycleTheme}
          title={THEME_LABELS[themePreference]}
          aria-label={THEME_LABELS[themePreference]}
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
        >
          <ThemeIcon className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          id="open-settings-btn"
          onClick={onOpenSettings}
          title="Studio Settings & Defaults"
          aria-label="Studio Settings"
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          id="load-demo-btn"
          disabled={isLoadingDemo}
          onClick={onLoadDemo}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline">
            {isLoadingDemo ? 'Loading…' : 'Try Demo'}
          </span>
          <span className="sm:hidden">{isLoadingDemo ? '…' : 'Demo'}</span>
        </button>

        {canInstallPwa && (
          <button
            type="button"
            id="install-pwa-btn"
            onClick={onInstallPwa}
            aria-label="Install SoundFrame app"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
            title="Install SoundFrame as an offline app"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install App</span>
            <span className="sm:hidden">Install</span>
          </button>
        )}

        <button
          type="button"
          id="header-export-btn"
          disabled={!canExport || isExporting}
          onClick={onExport}
          className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            canExport && !isExporting
              ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] active:scale-[0.98] shadow-sm'
              : 'bg-[var(--sf-subtle)] text-[var(--sf-text-muted)] cursor-not-allowed'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export MP4</span>
          <span className="sm:hidden">Export</span>
        </button>
      </div>
    </header>
  )
}
