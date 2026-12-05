import React, { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  Download,
  Info,
  Monitor,
  Moon,
  MoreHorizontal,
  Settings,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react'
import type { ThemePreference } from '../lib/theme'
import { ASPECT_PRESETS, type AspectRatioId } from '../types'

interface StudioHeaderProps {
  aspectRatio: AspectRatioId
  canExport: boolean
  isExporting: boolean
  isLoadingDemo: boolean
  canInstallPwa: boolean
  themePreference: ThemePreference
  onChangeAspect: (ratio: AspectRatioId) => void
  onCycleTheme: () => void
  onLoadDemo: () => void
  onInstallPwa: () => void
  onExport: () => void
  onOpenAbout: () => void
  onOpenSettings: () => void
  onOpenMobileMore: () => void
}

const THEME_LABELS: Record<ThemePreference, string> = {
  system: 'Theme: System (click to switch to Light)',
  light: 'Theme: Light (click to switch to Dark)',
  dark: 'Theme: Dark (click to switch to System)',
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  aspectRatio,
  canExport,
  isExporting,
  isLoadingDemo,
  canInstallPwa,
  themePreference,
  onChangeAspect,
  onCycleTheme,
  onLoadDemo,
  onInstallPwa,
  onExport,
  onOpenAbout,
  onOpenSettings,
  onOpenMobileMore,
}) => {
  const [aspectOpen, setAspectOpen] = useState(false)
  const aspectWrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aspectOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (
        aspectWrapRef.current &&
        !aspectWrapRef.current.contains(e.target as Node)
      ) {
        setAspectOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAspectOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [aspectOpen])

  const ThemeIcon =
    themePreference === 'light'
      ? Sun
      : themePreference === 'dark'
        ? Moon
        : Monitor

  return (
    <header className="relative z-30 shrink-0 h-12 lg:h-14 px-3 sm:px-4 lg:px-6 flex items-center justify-between border-b border-[var(--sf-border)] bg-[var(--sf-header)] backdrop-blur-md">
      {/* Left: Brand + Mobile Aspect Ratio Chip / Desktop Title & Version */}
      <div className="flex items-center gap-2 lg:gap-2.5 min-w-0">
        <img
          src="./favicon.svg"
          alt="SoundFrame logo"
          className="w-7 h-7 lg:w-8 lg:h-8 rounded-lg shadow-sm shrink-0"
        />

        {/* Mobile-only Inline Aspect Ratio Selector Popover */}
        <div ref={aspectWrapRef} className="relative lg:hidden">
          <button
            type="button"
            id="mobile-aspect-btn"
            aria-expanded={aspectOpen}
            aria-haspopup="listbox"
            aria-label={`Aspect ratio ${aspectRatio}`}
            onClick={() => setAspectOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--sf-subtle)] hover:bg-[var(--sf-subtle-hover)] text-[var(--sf-text)] border border-[var(--sf-border)] transition-colors"
          >
            <span className="font-mono-tabular">{aspectRatio}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 opacity-70 transition-transform ${
                aspectOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {aspectOpen && (
            <div
              id="mobile-aspect-popover"
              role="listbox"
              aria-label="Choose Instagram aspect ratio"
              className="absolute left-0 top-10 w-52 p-1.5 rounded-xl bg-[var(--sf-panel)] border border-[var(--sf-border)] shadow-2xl z-50 space-y-1"
            >
              {(Object.keys(ASPECT_PRESETS) as AspectRatioId[]).map((id) => {
                const item = ASPECT_PRESETS[id]
                const active = aspectRatio === id
                return (
                  <button
                    key={id}
                    id={`mobile-aspect-opt-${id.replace(':', '-')}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChangeAspect(id)
                      setAspectOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition-colors ${
                      active
                        ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                        : 'text-[var(--sf-text)] hover:bg-[var(--sf-subtle)]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-semibold">
                      {active && <Check className="w-3 h-3 shrink-0" />}
                      <span>{item.label}</span>
                    </span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        active ? 'opacity-75' : 'text-[var(--sf-text-muted)]'
                      }`}
                    >
                      {item.sublabel}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Desktop-only Title, Version Badge & Subtitle */}
        <div className="hidden lg:block leading-tight min-w-0">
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
              <span>{__APP_VERSION__}</span>
            </button>
          </div>
          <p className="text-[11px] text-[var(--sf-text-muted)]">
            Instagram Music Video Studio
          </p>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 lg:gap-2">
        {/* Desktop Studio Toolbar */}
        <div className="hidden lg:flex items-center gap-2">
          <a
            id="header-docs-link"
            href="./docs/"
            title="Open SoundFrame Documentation"
            aria-label="Open SoundFrame Documentation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{isLoadingDemo ? 'Loading…' : 'Try Demo'}</span>
          </button>

          {canInstallPwa && (
            <button
              type="button"
              id="install-pwa-btn"
              onClick={onInstallPwa}
              aria-label="Install SoundFrame app"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
              title="Install SoundFrame as an offline app"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Install App</span>
            </button>
          )}
        </div>

        {/* Mobile-only Overflow Sheet Trigger */}
        <button
          type="button"
          id="mobile-more-btn"
          onClick={onOpenMobileMore}
          aria-label="More studio options"
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--sf-subtle)] hover:bg-[var(--sf-subtle-hover)] text-[var(--sf-text)] border border-[var(--sf-border)] transition-colors"
        >
          <MoreHorizontal className="w-4 h-4" />
        </button>

        {/* Primary Export Pill */}
        <button
          type="button"
          id="header-export-btn"
          disabled={!canExport || isExporting}
          onClick={onExport}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full lg:rounded-xl text-xs font-semibold transition-all ${
            canExport && !isExporting
              ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] active:scale-[0.98] shadow-sm'
              : 'bg-[var(--sf-subtle)] text-[var(--sf-text-muted)] cursor-not-allowed'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="lg:hidden">Export</span>
          <span className="hidden lg:inline">Export MP4</span>
        </button>
      </div>
    </header>
  )
}
