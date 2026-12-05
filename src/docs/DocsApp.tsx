import React, { useState } from 'react'
import {
  ArrowLeft,
  AudioLines,
  Bug,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  Keyboard,
  Layers,
  Monitor,
  Moon,
  Scissors,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useThemePreference } from '../lib/theme'

const REPO_URL = 'https://github.com/Ranjandas/soundframe'
const ISSUES_URL = `${REPO_URL}/issues/new`

const SAMPLE_LRC = `[00:00.50] Slow down the evening sky tonight
[00:03.10] Amber waves drifting across the tide
[00:05.80] Every soft chord lingers in the air
[00:08.60] Holding onto melodies we used to share`

const NAV_ITEMS = [
  { id: 'quick-start', label: 'Quick Start', icon: Sparkles },
  { id: 'templates', label: 'Templates & Ratios', icon: Layers },
  { id: 'eq-color', label: 'EQ & Color Engine', icon: AudioLines },
  { id: 'lyrics', label: 'Synced Lyrics', icon: FileText },
  { id: 'languages', label: 'Languages & Fonts', icon: Globe },
  { id: 'settings', label: 'Settings & Defaults', icon: Settings },
  { id: 'pwa-install', label: 'Install as App', icon: Smartphone },
  { id: 'export-privacy', label: 'Export & Privacy', icon: ShieldCheck },
] as const

const SUPPORTED_SCRIPTS = [
  { name: 'Latin / European', sample: 'Golden Hour Waves', dir: 'LTR', font: 'Plus Jakarta Sans / Newsreader' },
  { name: 'Malayalam', sample: 'അലകളിൽ ഒഴുകുന്ന മധുരസംഗീതം', dir: 'LTR', font: 'Noto Sans / Serif Malayalam' },
  { name: 'Hindi / Devanagari', sample: 'लहरों के संग बहे एक मीठी तरंग', dir: 'LTR', font: 'Noto Sans / Serif Devanagari' },
  { name: 'Tamil', sample: 'அலைகளில் மிதக்கும் இனிய ராகம்', dir: 'LTR', font: 'Noto Sans / Serif Tamil' },
  { name: 'Telugu / Kannada / Bengali', sample: 'সঙ্গীতের সুরে ভাসে সন্ধ্যা', dir: 'LTR', font: 'Noto Sans / Serif Regional' },
  { name: 'Arabic / Urdu', sample: 'تحمل الأمواج لحناً دافئاً وجديد', dir: 'RTL', font: 'Noto Sans / Naskh Arabic' },
  { name: 'Japanese / Chinese / Korean', sample: '静かな夕暮れ、波が揺れている', dir: 'CJK', font: 'Noto Sans / Serif CJK' },
]

export const DocsApp: React.FC = () => {
  const { preference, cycleTheme } = useThemePreference()
  const [copiedLrc, setCopiedLrc] = useState(false)

  const ThemeIcon =
    preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor

  const handleCopySampleLrc = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_LRC)
      setCopiedLrc(true)
      setTimeout(() => setCopiedLrc(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--sf-bg)] text-[var(--sf-text)]">
      {/* Sticky SoundFrame-styled Top Bar */}
      <header className="sticky top-0 z-30 h-14 px-4 lg:px-8 flex items-center justify-between border-b border-[var(--sf-border)] bg-[var(--sf-header)] backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <a href="../" className="flex items-center gap-2.5 group">
            <img
              src="../favicon.svg"
              alt="SoundFrame logo"
              className="w-8 h-8 rounded-lg shadow-sm"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold tracking-tight text-[var(--sf-text)]">
                  SoundFrame
                </span>
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] border border-[var(--sf-border)]">
                  Docs
                </span>
              </div>
              <p className="hidden sm:block text-[11px] font-mono-tabular text-[var(--sf-text-muted)]">
                {__APP_VERSION__} · {__APP_RELEASE_DATE__}
              </p>
            </div>
          </a>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            id="docs-theme-toggle"
            onClick={cycleTheme}
            title={`Theme: ${preference} (click to cycle)`}
            aria-label={`Theme: ${preference}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
          >
            <ThemeIcon className="w-3.5 h-3.5" />
          </button>

          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
          >
            <Bug className="w-3.5 h-3.5" />
            <span>Report Issue</span>
          </a>

          <a
            id="docs-open-studio-btn"
            href="../"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] transition-colors shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Open Studio</span>
          </a>
        </div>
      </header>

      {/* Mobile Horizontal Jump Nav */}
      <nav
        aria-label="Documentation sections"
        className="lg:hidden sticky top-14 z-20 px-4 py-2.5 bg-[var(--sf-panel)]/95 backdrop-blur-md border-b border-[var(--sf-border)] overflow-x-auto"
      >
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          {NAV_ITEMS.map(({ id, label }) => (
            <a
              key={id}
              href={`#${id}`}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] border border-[var(--sf-border)]"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>

      {/* Main Content Grid */}
      <div className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Desktop Sticky Sidebar TOC */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 space-y-6">
            <div className="space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--sf-text-muted)]">
                Guide
              </p>
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)] hover:bg-[var(--sf-subtle)] transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </a>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-2.5">
              <p className="text-xs font-semibold text-[var(--sf-text)]">
                Release {__APP_VERSION__}
              </p>
              <p className="text-[11px] text-[var(--sf-text-secondary)] leading-relaxed">
                100% browser-based PWA. Zero uploads, zero servers, offline ready.
              </p>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
              >
                <span>GitHub Repository</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </aside>

        {/* Documentation Body */}
        <main className="lg:col-span-9 space-y-12 min-w-0 pb-16">
          {/* Hero Banner */}
          <section className="p-6 sm:p-8 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-sm space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono-tabular text-[11px] font-medium px-2.5 py-0.5 rounded-md border"
                style={{
                  backgroundColor: 'var(--sf-badge-amber-bg)',
                  color: 'var(--sf-badge-amber-text)',
                  borderColor: 'var(--sf-badge-amber-border)',
                }}
              >
                {__APP_VERSION__}
              </span>
              <span className="text-xs text-[var(--sf-text-muted)]">
                Updated {__APP_RELEASE_DATE__}
              </span>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--sf-text)]">
                SoundFrame Documentation
              </h1>
              <p className="text-sm text-[var(--sf-text-secondary)] leading-relaxed max-w-2xl">
                SoundFrame turns a static cover photo and an audio track into an Instagram-ready music player video with real FFT EQ visualizers and Tap-to-Sync cover lyrics — rendered locally on your phone or laptop.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href="../"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Launch SoundFrame Studio</span>
              </a>
              <a
                href="#lyrics"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--sf-subtle)] text-[var(--sf-text)] hover:bg-[var(--sf-subtle-hover)] border border-[var(--sf-border)] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Cover Lyrics Guide</span>
              </a>
            </div>
          </section>

          {/* 1. Quick Start */}
          <section id="quick-start" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Quick Start
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                Create an Instagram-ready music video in under a minute — or tap <strong>Try Demo</strong> in the studio header to explore immediately.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  step: '01',
                  title: 'Drop Photo & Audio',
                  body: 'Upload or drag-and-drop any JPG/PNG/WebP photo alongside an MP3, WAV, M4A, OGG, or FLAC track (plus optional .LRC lyrics).',
                },
                {
                  step: '02',
                  title: 'Trim, Frame & Style',
                  body: 'Slide your 15s / 30s / 60s highlight on the waveform, drag directly on the canvas to frame your photo, pick a template and EQ style, and optionally sync cover lyrics.',
                },
                {
                  step: '03',
                  title: 'Export H.264 MP4',
                  body: 'Click Export MP4 to render offline at 1080p (30 or 60 fps). Download directly on desktop or use Share / Save straight into your phone camera roll.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-2"
                >
                  <span className="font-mono-tabular text-xs font-semibold text-amber-600 dark:text-amber-400">
                    STEP {item.step}
                  </span>
                  <h3 className="text-sm font-semibold text-[var(--sf-text)]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--sf-surface-alt)] border border-[var(--sf-border)] flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--sf-text)]">
                <Keyboard className="w-4 h-4 text-amber-500" />
                <span>Studio Shortcuts</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[var(--sf-text-secondary)]">
                <span>
                  <kbd className="font-mono-tabular px-1.5 py-0.5 rounded bg-[var(--sf-surface)] border border-[var(--sf-border)] text-[var(--sf-text)]">
                    Space
                  </kbd>{' '}
                  Play / Pause (or stamp next lyric during Tap-to-Sync)
                </span>
                <span>·</span>
                <span>
                  <strong className="text-[var(--sf-text)]">Drag Canvas</strong>{' '}
                  Reposition photo focal point
                </span>
                <span>·</span>
                <span>
                  <strong className="text-[var(--sf-text)]">Tap Canvas / Dock (Mobile)</strong>{' '}
                  Play or pause preview; tap active tab or Done to expand fullscreen
                </span>
              </div>
            </div>
          </section>

          {/* 2. Templates & Aspect Ratios */}
          <section id="templates" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Player Templates &amp; Instagram Aspect Ratios
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                Switch between four studio templates and three native 1080p Instagram dimensions at any time.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  name: 'Streaming',
                  tag: 'Default',
                  desc: 'Atmospheric blurred photo backdrop, centered album cover with studio shadow, optional song & artist metadata, live EQ bars, scrub bar, and classic playback controls.',
                },
                {
                  name: 'Glass Dock',
                  tag: 'Full-Bleed Photo',
                  desc: 'Keeps your uploaded photo sharp across the entire frame with a genuine frosted-glass player dock overlaid near the bottom.',
                },
                {
                  name: 'Glass Cover',
                  tag: 'Cover + Blur + Dock',
                  desc: 'Combines the atmospheric blurred backdrop and elevated framed cover artwork from Streaming with the frosted-glass player dock below.',
                },
                {
                  name: 'Lyrics Hero',
                  tag: 'Lyrics Centerpiece',
                  desc: 'Compact mini-cover header paired with a spacious Apple Music–style centerpiece lyrics canvas, EQ visualizer, and progress bar.',
                },
              ].map((tpl) => (
                <div
                  key={tpl.name}
                  className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--sf-text)]">
                      {tpl.name}
                    </h3>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-[var(--sf-subtle)] text-[var(--sf-text-secondary)] border border-[var(--sf-border)]">
                      {tpl.tag}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                    {tpl.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--sf-border)] bg-[var(--sf-surface-alt)] text-[var(--sf-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Preset</th>
                    <th className="px-4 py-2.5 font-semibold">Resolution</th>
                    <th className="px-4 py-2.5 font-semibold">Best For</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sf-border)]">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[var(--sf-text)]">4:5 Feed</td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[var(--sf-text-secondary)]">1080×1350</td>
                    <td className="px-4 py-2.5 text-[var(--sf-text-secondary)]">Maximum vertical screen space on standard Instagram Feed posts</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[var(--sf-text)]">1:1 Square</td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[var(--sf-text-secondary)]">1080×1080</td>
                    <td className="px-4 py-2.5 text-[var(--sf-text-secondary)]">Classic album-cover grid aesthetic &amp; carousel posts</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-[var(--sf-text)]">9:16 Reels</td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[var(--sf-text-secondary)]">1080×1920</td>
                    <td className="px-4 py-2.5 text-[var(--sf-text-secondary)]">Full-screen Instagram Reels &amp; Stories (with built-in top/bottom UI safe zones)</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. EQ Visualizers & Color Engine */}
          <section id="eq-color" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Real FFT EQ Visualizers &amp; Color Extraction
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                SoundFrame analyzes the actual frequency spectrum of your audio track (48 Hz – 8.2 kHz) using a deterministic 1024-point Cooley-Tukey FFT shared between live preview and offline export, guaranteeing exact 1:1 audio-visual sync.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { name: 'EQ Bars', desc: '36 rounded vertical spectrum bars with smooth attack/release physics and specular peak glints.' },
                { name: 'Mirrored', desc: '44 center-out symmetrical soundwave bars anchored on a fine center axis.' },
                { name: 'Pill Wave', desc: '26 segmented retro LED pill columns with layered intensity lighting.' },
              ].map((eq) => (
                <div
                  key={eq.name}
                  className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-1.5"
                >
                  <h3 className="text-sm font-semibold text-[var(--sf-text)]">{eq.name}</h3>
                  <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">{eq.desc}</p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--sf-surface-alt)] border border-[var(--sf-border)] flex items-start gap-3 text-xs">
              <Scissors className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-[var(--sf-text-secondary)] leading-relaxed">
                <strong className="text-[var(--sf-text)]">Clip Time vs. Original Song Time:</strong>{' '}
                When you trim a 30-second chorus starting at <code className="font-mono-tabular">0:45</code>, toggle{' '}
                <strong className="text-[var(--sf-text)]">Progress Bar Timestamps</strong> between{' '}
                <code className="font-mono-tabular">0:00 → 0:30</code> (Clip Time) or{' '}
                <code className="font-mono-tabular">0:45 → 1:15</code> (Original Song Time).
              </p>
            </div>
          </section>

          {/* 4. Synced Lyrics & Tap-to-Sync */}
          <section id="lyrics" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Synced Lyrics &amp; Tap-to-Sync (Built for Covers)
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                Acoustic and live covers rarely match the tempo of original studio recordings. SoundFrame includes a real-time Tap-to-Sync studio so you can sync a 30-second clip in one listen.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { name: 'Line Focus', desc: 'Apple Music–style 3-line gliding window: previous line faded, active line crisp & centered, next line peeking below.' },
                { name: 'Word Reveal', desc: 'Smooth progressive sweep illuminates words across the active line between timestamps (automatically sweeps right-to-left for RTL scripts).' },
                { name: 'Caption', desc: 'Minimal 1–2 line cinema-style frosted pill ideal for keeping full-bleed photography unobstructed.' },
                { name: 'Paragraph', desc: 'Scrolling verse sheet with a subtle accent indicator rail highlighting the active line.' },
              ].map((st) => (
                <div
                  key={st.name}
                  className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-1"
                >
                  <h3 className="text-sm font-semibold text-[var(--sf-text)]">{st.name}</h3>
                  <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">{st.desc}</p>
                </div>
              ))}
            </div>

            <div className="p-5 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-3">
              <h3 className="text-sm font-semibold text-[var(--sf-text)]">
                How to Sync a Cover Track
              </h3>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                <li>Enable <strong className="text-[var(--sf-text)]">Synced Lyrics</strong> and paste plain lyrics (one line per row) or import/drag an <code className="font-mono-tabular">.lrc</code> file.</li>
                <li>Tap <strong className="text-[var(--sf-text)]">Start Tap-to-Sync</strong> — playback restarts from your clip start.</li>
                <li>Press <kbd className="font-mono-tabular px-1.5 py-0.5 rounded bg-[var(--sf-input)] border border-[var(--sf-border)] text-[var(--sf-text)]">Space</kbd> (or tap the big thumb button on mobile) right as each line begins. Tap <strong className="text-[var(--sf-text)]">Undo tap</strong> if you hit early.</li>
                <li>Fine-tune any line with <code className="font-mono-tabular">-</code> / <code className="font-mono-tabular">+</code> (<code className="font-mono-tabular">±0.2s</code>) or shift every line at once with <code className="font-mono-tabular">-0.5s</code> / <code className="font-mono-tabular">+0.5s</code>.</li>
                <li>Click <strong className="text-[var(--sf-text)]">Copy LRC</strong> to save your custom cover timestamps for future edits.</li>
              </ol>

              {/* Sample LRC Block */}
              <div className="rounded-xl bg-[var(--sf-input)] border border-[var(--sf-border)] overflow-hidden">
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-[var(--sf-border)] text-[11px] text-[var(--sf-text-muted)]">
                  <span className="font-mono-tabular">example-cover.lrc</span>
                  <button
                    type="button"
                    onClick={handleCopySampleLrc}
                    className="inline-flex items-center gap-1 text-[var(--sf-text-secondary)] hover:text-[var(--sf-text)]"
                  >
                    {copiedLrc ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedLrc ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="p-3.5 text-xs font-mono-tabular text-[var(--sf-text)] overflow-x-auto leading-relaxed">
                  {SAMPLE_LRC}
                </pre>
              </div>
            </div>
          </section>

          {/* 5. Languages & Fonts */}
          <section id="languages" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Multilingual Scripts &amp; Offline Font Caching
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                Paste lyrics in any script — SoundFrame auto-detects the Unicode script, loads the matching Noto Sans / Serif font on demand, caches it in the PWA Service Worker for offline reuse, and applies proper RTL direction or CJK word-boundary wrapping.
              </p>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[var(--sf-border)] bg-[var(--sf-surface)]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--sf-border)] bg-[var(--sf-surface-alt)] text-[var(--sf-text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Script</th>
                    <th className="px-4 py-2.5 font-semibold">Example</th>
                    <th className="px-4 py-2.5 font-semibold">Layout</th>
                    <th className="px-4 py-2.5 font-semibold">On-Demand Font</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--sf-border)]">
                  {SUPPORTED_SCRIPTS.map((row) => (
                    <tr key={row.name}>
                      <td className="px-4 py-2.5 font-medium text-[var(--sf-text)] whitespace-nowrap">{row.name}</td>
                      <td
                        dir={row.dir === 'RTL' ? 'rtl' : 'ltr'}
                        className="px-4 py-2.5 text-[var(--sf-text)]"
                      >
                        {row.sample}
                      </td>
                      <td className="px-4 py-2.5 font-mono-tabular text-[var(--sf-text-secondary)]">{row.dir}</td>
                      <td className="px-4 py-2.5 text-[var(--sf-text-muted)] whitespace-nowrap">{row.font}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5.5 Settings & Remembered Defaults */}
          <section id="settings" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Studio Settings &amp; Remembered Defaults
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                Open the gear icon in the Studio header to configure set-once preferences so every new song starts with your signature look.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--sf-text)]">
                  Auto-Remembered Between Songs
                </h3>
                <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                  Aspect ratio, player template, EQ visualizer style, accent color mode, fades, progress bar timestamp mode, export FPS, and lyrics styling are automatically saved in local browser storage.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--sf-text)]">
                  New Song Defaults
                </h3>
                <p className="text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                  Set a <strong className="text-[var(--sf-text)]">Default Artist Name</strong>, <strong className="text-[var(--sf-text)]">Default Clip Length</strong> (<code className="font-mono-tabular">15s / 30s / 60s / Full</code>), and <strong className="text-[var(--sf-text)]">Default Fades</strong>. Whenever you drop a new audio file, SoundFrame applies your defaults, reads the new song title from the filename, and clears old lyric lines automatically.
                </p>
              </div>
            </div>
          </section>

          {/* 6. Install as PWA */}
          <section id="pwa-install" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Install SoundFrame as a Phone or Desktop App
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                SoundFrame is an installable Progressive Web App (PWA). Once opened once, the studio, docs, and cached fonts work completely offline.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-2">
                <h3 className="text-sm font-semibold text-[var(--sf-text)]">iPhone / iPad (Safari)</h3>
                <ol className="list-decimal list-inside space-y-1 text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                  <li>Open SoundFrame in Safari.</li>
                  <li>Tap the <strong className="text-[var(--sf-text)]">Share</strong> button at the bottom bar.</li>
                  <li>Choose <strong className="text-[var(--sf-text)]">Add to Home Screen</strong>.</li>
                  <li>After exporting, tap <strong className="text-[var(--sf-text)]">Share / Save</strong> to save the MP4 straight into Apple Photos or Instagram.</li>
                </ol>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-2">
                <h3 className="text-sm font-semibold text-[var(--sf-text)]">Android / Desktop (Chrome &amp; Edge)</h3>
                <ol className="list-decimal list-inside space-y-1 text-xs text-[var(--sf-text-secondary)] leading-relaxed">
                  <li>Open SoundFrame in Chrome or Edge.</li>
                  <li>Tap the <strong className="text-[var(--sf-text)]">Install</strong> button in the SoundFrame header (or browser address bar).</li>
                  <li>Launch SoundFrame anytime from your Home Screen or app launcher — even in airplane mode.</li>
                </ol>
              </div>
            </div>
          </section>

          {/* 7. Export, Privacy & Releases */}
          <section id="export-privacy" className="scroll-mt-24 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-[var(--sf-text)]">
                Export Engine, Privacy &amp; Releases
              </h2>
              <p className="text-xs text-[var(--sf-text-secondary)]">
                Every photo, song, lyric line, and exported video stays strictly on your device.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[var(--sf-surface)] border border-[var(--sf-border)] space-y-3 text-xs text-[var(--sf-text-secondary)] leading-relaxed">
              <p>
                <strong className="text-[var(--sf-text)]">Instagram-Ready MP4 Encoding:</strong>{' '}
                SoundFrame renders frames deterministically on HTML5 Canvas and encodes directly in your browser using{' '}
                <strong className="text-[var(--sf-text)]">WebCodecs (`H.264` 8 Mbps + `AAC-LC` 192 kbps)</strong> muxed with{' '}
                <code className="font-mono-tabular">mp4-muxer</code> (<code className="font-mono-tabular">fastStart</code> moov atom for instant mobile &amp; Instagram playback). On browsers without WebCodecs, it falls back gracefully to <code className="font-mono-tabular">MediaRecorder</code>.
              </p>
              <p>
                <strong className="text-[var(--sf-text)]">Release Cadence:</strong>{' '}
                Production builds on GitHub Pages are deployed exclusively from tagged releases (<code className="font-mono-tabular">v*</code>). You can check your installed version and release date anytime by clicking the version badge in the Studio header.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--sf-border)]">
                <a
                  href={ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--sf-cta-bg)] text-[var(--sf-cta-text)] hover:bg-[var(--sf-cta-hover)] transition-colors"
                >
                  <Bug className="w-3.5 h-3.5" />
                  <span>Report an Issue or Request a Feature</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
                <span className="font-mono-tabular text-[11px] text-[var(--sf-text-muted)]">
                  SoundFrame {__APP_VERSION__} · Commit {__APP_COMMIT__}
                </span>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
