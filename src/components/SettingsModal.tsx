import React, { useEffect } from 'react'
import { Monitor, Moon, RotateCcw, Sun, X } from 'lucide-react'
import type { DefaultClipLength, UserPreferences } from '../lib/preferences'
import type { ThemePreference } from '../lib/theme'
import type { TimestampMode } from '../types'

interface SettingsModalProps {
  isOpen: boolean
  preferences: UserPreferences
  themePreference: ThemePreference
  timestampMode: TimestampMode
  fps: 30 | 60
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void
  onChangeTheme: (pref: ThemePreference) => void
  onChangeTimestampMode: (mode: TimestampMode) => void
  onChangeFps: (fps: 30 | 60) => void
  onResetDefaults: () => void
  onClose: () => void
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  preferences,
  themePreference,
  timestampMode,
  fps,
  onUpdatePreferences,
  onChangeTheme,
  onChangeTimestampMode,
  onChangeFps,
  onResetDefaults,
  onClose,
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative w-full max-w-md max-h-[88dvh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--sf-border)] shrink-0">
          <div>
            <h2
              id="settings-modal-title"
              className="text-sm font-semibold text-[var(--sf-text)]"
            >
              Studio Settings
            </h2>
            <p className="text-[11px] text-[var(--sf-text-muted)] mt-0.5">
              Defaults &amp; preferences saved locally on this device
            </p>
          </div>
          <button
            type="button"
            id="close-settings-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)] transition-colors"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 space-y-5 overflow-y-auto studio-scroll">
          {/* 1. Remember Settings */}
          <div className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)]">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[var(--sf-text)]">
                Remember Last Used Settings
              </p>
              <p className="text-[11px] text-[var(--sf-text-secondary)] leading-relaxed">
                Automatically keeps your aspect ratio, template, EQ style, accent mode, fades, and lyrics styling for the next song.
              </p>
            </div>
            <button
              type="button"
              id="settings-remember-toggle"
              role="switch"
              aria-checked={preferences.rememberSettings}
              onClick={() =>
                onUpdatePreferences({
                  rememberSettings: !preferences.rememberSettings,
                })
              }
              className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                preferences.rememberSettings
                  ? 'bg-amber-500'
                  : 'bg-[var(--sf-subtle-hover)]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                  preferences.rememberSettings ? 'translate-x-4.5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* 2. Creator Defaults */}
          <div className="space-y-3.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
              New Song Defaults
            </h3>

            {/* Default Artist Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="settings-default-artist"
                className="block text-xs font-medium text-[var(--sf-text)]"
              >
                Default Artist Name
              </label>
              <input
                id="settings-default-artist"
                type="text"
                value={preferences.defaultArtist}
                onChange={(e) =>
                  onUpdatePreferences({ defaultArtist: e.target.value })
                }
                placeholder="e.g. Your name or @handle (auto-filled on new tracks)"
                maxLength={60}
                className="w-full px-3 py-2 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)] text-xs text-[var(--sf-text)] placeholder:text-[var(--sf-text-muted)] focus:outline-none focus:border-[var(--sf-border-strong)]"
              />
            </div>

            {/* Default Clip Length */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--sf-text)]">
                Default Clip Length
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)]">
                {([15, 30, 60, 'full'] as DefaultClipLength[]).map((len) => {
                  const active = preferences.defaultClipLength === len
                  return (
                    <button
                      key={String(len)}
                      id={`settings-clip-${len}`}
                      type="button"
                      onClick={() =>
                        onUpdatePreferences({ defaultClipLength: len })
                      }
                      className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                          : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
                      }`}
                    >
                      {len === 'full' ? 'Full' : `${len}s`}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Default Fade In / Fade Out */}
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--sf-text)]">
                  Default Fade In
                </span>
                <select
                  id="settings-fade-in"
                  value={preferences.defaultFadeIn}
                  onChange={(e) =>
                    onUpdatePreferences({
                      defaultFadeIn: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--sf-input)] text-[var(--sf-text)] text-xs border border-[var(--sf-border)] focus:outline-none focus:border-[var(--sf-border-strong)]"
                >
                  <option value={0}>Off</option>
                  <option value={1}>1s</option>
                  <option value={2}>2s</option>
                  <option value={3}>3s</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="block text-xs font-medium text-[var(--sf-text)]">
                  Default Fade Out
                </span>
                <select
                  id="settings-fade-out"
                  value={preferences.defaultFadeOut}
                  onChange={(e) =>
                    onUpdatePreferences({
                      defaultFadeOut: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--sf-input)] text-[var(--sf-text)] text-xs border border-[var(--sf-border)] focus:outline-none focus:border-[var(--sf-border-strong)]"
                >
                  <option value={0}>Off</option>
                  <option value={1}>1s</option>
                  <option value={2}>2s</option>
                  <option value={3}>3s</option>
                </select>
              </label>
            </div>
          </div>

          {/* 3. Player & Export */}
          <div className="space-y-3.5 pt-4 border-t border-[var(--sf-border)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
              Player &amp; Export
            </h3>

            {/* Progress Bar Timestamps */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[var(--sf-text)]">
                Progress Bar Timestamps
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)]">
                <button
                  type="button"
                  id="timestamp-mode-clip"
                  onClick={() => onChangeTimestampMode('clip')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                    timestampMode === 'clip'
                      ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                      : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
                  }`}
                >
                  Clip Time (0:00)
                </button>
                <button
                  type="button"
                  id="timestamp-mode-track"
                  onClick={() => onChangeTimestampMode('track')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors ${
                    timestampMode === 'track'
                      ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                      : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
                  }`}
                >
                  Original Song Time
                </button>
              </div>
            </div>

            {/* Export Frame Rate */}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[var(--sf-text)]">
                  Export Frame Rate
                </p>
                <p className="text-[11px] text-[var(--sf-text-muted)]">
                  30 fps is faster; 60 fps is ultra-smooth
                </p>
              </div>
              <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)]">
                {([30, 60] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    id={`fps-btn-${rate}`}
                    onClick={() => onChangeFps(rate)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium font-mono-tabular transition-colors ${
                      fps === rate
                        ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                        : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
                    }`}
                  >
                    {rate} fps
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4. Appearance */}
          <div className="space-y-2.5 pt-4 border-t border-[var(--sf-border)]">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
              Appearance
            </h3>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)]">
              {(
                [
                  { id: 'system', label: 'System', icon: Monitor },
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = themePreference === id
                return (
                  <button
                    key={id}
                    id={`settings-theme-${id}`}
                    type="button"
                    onClick={() => onChangeTheme(id)}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)]'
                        : 'text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-t border-[var(--sf-border)] bg-[var(--sf-surface-alt)] shrink-0">
          <button
            type="button"
            id="settings-reset-btn"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Defaults</span>
          </button>
          <button
            type="button"
            id="settings-done-btn"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
