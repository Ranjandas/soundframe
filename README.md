# SoundFrame

**SoundFrame** is a 100% client-side Progressive Web App (PWA) that turns a static photo and an audio file into an Instagram-ready music player video with real audio-reactive EQ visualizers.

## Features

- **Instagram Aspect Ratios**: `4:5` Feed (`1080×1350`, default), `1:1` Square (`1080×1080`), and `9:16` Reels/Stories (`1080×1920`).
- **Two Switchable Player Templates**:
  - **Streaming Player**: Blurred atmospheric backdrop, centered album cover, optional song/artist text, EQ visualizer, progress bar with live timestamps, and playback controls.
  - **Floating Glass**: Full-bleed crisp photo with a frosted-glass player dock overlaid near the bottom.
- **Audio-Reactive EQ Visualizers**: Real deterministic FFT frequency spectrum analysis with 3 styles (**EQ Bars**, **Mirrored Wave**, **Pill Wave**) so live preview and exported video match 1:1.
- **Visual Waveform Trimmer**: Drag start/end handles or slide the highlight window across the track, with `15s` / `30s` / `60s` / `Full Track` presets and smooth fade-in / fade-out controls.
- **Customization**:
  - Auto-extracted accent color & palette swatches from your uploaded photo (+ manual color picker).
  - Direct drag-to-frame focal point + zoom slider.
  - Progress bar timestamp mode toggle (**Clip Time `0:00`** vs **Original Song Time**).
  - Optional toggleable **Song Title & Artist** text.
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
