# SoundFrame

**SoundFrame** is a 100% client-side Progressive Web App (PWA) that turns a static photo and an audio file into an Instagram-ready music player video with real audio-reactive EQ visualizers.

## Features

- **Instagram Aspect Ratios**: `4:5` Feed (`1080×1350`, default), `1:1` Square (`1080×1080`), and `9:16` Reels/Stories (`1080×1920`).
- **Four Switchable Player Templates**:
  - **Streaming Player**: Blurred atmospheric backdrop, centered album cover, optional song/artist text, EQ visualizer, progress bar, and synced lyrics support.
  - **Glass Dock**: Full-bleed crisp photo with a frosted-glass player dock overlaid near the bottom (and floating synced lyrics above the dock when enabled).
  - **Glass Cover**: Atmospheric blurred backdrop and framed cover photo from Streaming paired with the frosted-glass dock below.
  - **Lyrics Hero**: Mini album cover header with a spacious Apple Music–style centerpiece synced lyrics stage.
- **Synced Lyrics & Tap-to-Sync Studio (Built for Covers)**:
  - 4 progression styles: **Line Focus**, **Word-by-Word Reveal**, **Minimal Caption**, and **Scrolling Paragraph**.
  - **Tap-to-Sync** mode (`Spacebar` or 1-thumb mobile stamping pad) with undo, per-line `±0.2s` nudging, global `±0.5s` shift, `.lrc` import/drag-and-drop, and **Copy LRC** export.
  - **Multi-Language & Script Support**: Automatic script detection and on-demand offline-cached Noto fonts for Latin, Malayalam, Devanagari/Hindi, Tamil, Telugu, Kannada, Bengali, Gujarati, Punjabi, Arabic/Urdu (**RTL**), Hebrew (**RTL**), Japanese, Korean, and Chinese (**CJK** word-boundary wrapping).
- **Audio-Reactive EQ Visualizers**: Real deterministic FFT frequency spectrum analysis with 3 styles (**EQ Bars**, **Mirrored Wave**, **Pill Wave**) so live preview and exported video match 1:1.
- **Visual Waveform Trimmer**: Drag start/end handles or slide the highlight window across the track, with `15s` / `30s` / `60s` / `Full Track` presets and smooth fade-in / fade-out controls.
- **Customization, Settings & Themes**:
  - Auto-extracted accent color & palette swatches from your uploaded photo (+ manual color picker).
  - Direct drag-to-frame focal point + zoom slider.
  - Studio Settings modal with remembered last-used styling across songs, Default Artist Name, Default Clip Length, Default Fades, Timestamp Mode (`Clip Time` vs `Original Song Time`), Export FPS (`30/60`), and System / Light / Dark appearance.
  - Optional toggleable **Song Title & Artist** text.
- **Native Mobile Studio UX**: Zero-page-scroll `100dvh` mobile layout with inline top-bar aspect switcher, `•••` overflow action sheet, adaptive live canvas with tap-to-play/pause, collapsible/expandable bottom tool sheets, and a fixed 5-tab thumb dock (`Media`, `Trim`, `Style`, `Lyrics`, `Text`).
- **Offline Instagram MP4 Export**: Deterministic offline frame-by-frame HTML5 Canvas rendering + **WebCodecs (`H.264` + `AAC`)** muxed via `mp4-muxer` (fast-start `.mp4`), plus mobile **Share / Save** support via the Web Share API.
- **PWA & Offline-Ready**: Installable on iOS, Android, and desktop via Workbox service worker — works with zero backend and zero custom HTTP headers.

## Local Development

```bash
npm install
npm run dev
```

## Build Production Bundle

```bash
npm run build
npm run preview
```

## Deploy as a PWA on GitHub Pages

This repository includes a ready-to-use workflow at `.github/workflows/deploy.yml` and relative asset paths (`base: './'`) so it deploys cleanly at `https://<username>.github.io/<repo>/`:

1. Push this directory to a GitHub repository on the `main` branch.
2. In your repository on GitHub, open **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push to `main` (or trigger the workflow manually under **Actions**). Your PWA will be live over HTTPS and installable on iOS/Android Home Screens.
