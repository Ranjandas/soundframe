import React from 'react'
import { Download, Info, Smartphone, Sparkles } from 'lucide-react'

interface StudioHeaderProps {
  canExport: boolean
  isExporting: boolean
  isLoadingDemo: boolean
  canInstallPwa: boolean
  onLoadDemo: () => void
  onInstallPwa: () => void
  onExport: () => void
  onOpenAbout: () => void
}

export const StudioHeader: React.FC<StudioHeaderProps> = ({
  canExport,
  isExporting,
  isLoadingDemo,
  canInstallPwa,
  onLoadDemo,
  onInstallPwa,
  onExport,
  onOpenAbout,
}) => {
  return (
    <header className="sticky top-0 z-30 h-14 px-4 lg:px-6 flex items-center justify-between border-b border-white/8 bg-[#0c0d10]/85 backdrop-blur-md">
      {/* Brand + Version / About trigger */}
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="./favicon.svg"
          alt="SoundFrame logo"
          className="w-8 h-8 rounded-lg shadow-sm shrink-0"
        />
        <div className="leading-tight min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[15px] font-bold tracking-tight text-zinc-100">
              SoundFrame
            </h1>
            <button
              type="button"
              id="open-about-btn"
              onClick={onOpenAbout}
              title={`About SoundFrame ${__APP_VERSION__}`}
              aria-label={`About SoundFrame ${__APP_VERSION__}`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono-tabular font-medium bg-white/[0.06] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.12] border border-white/8 transition-colors"
            >
              <Info className="w-3 h-3 shrink-0" />
              <span className="hidden sm:inline">{__APP_VERSION__}</span>
            </button>
          </div>
          <p className="hidden sm:block text-[11px] text-zinc-500">
            Instagram Music Video Studio
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          id="load-demo-btn"
          disabled={isLoadingDemo}
          onClick={onLoadDemo}
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12] border border-white/8 transition-colors disabled:opacity-50"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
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
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12] border border-white/8 transition-colors"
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
              ? 'bg-zinc-100 text-zinc-950 hover:bg-white active:scale-[0.98] shadow-sm'
              : 'bg-white/10 text-zinc-500 cursor-not-allowed'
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
