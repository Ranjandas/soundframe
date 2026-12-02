import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

function runGit(cmd: string): string {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return ''
  }
}

function resolveReleaseMetadata() {
  const pkg = JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
  ) as { version: string }

  const envVersion = process.env.VITE_APP_VERSION?.trim()
  const refTag =
    process.env.GITHUB_REF_TYPE === 'tag'
      ? process.env.GITHUB_REF_NAME?.trim()
      : ''
  const exactGitTag = runGit('git describe --tags --exact-match')
  const version = envVersion || refTag || exactGitTag || `v${pkg.version}-dev`

  const releaseDate =
    process.env.VITE_APP_RELEASE_DATE?.trim() ||
    runGit('git log -1 --format=%cs') ||
    new Date().toISOString().slice(0, 10)

  const commit = runGit('git rev-parse --short HEAD') || 'local'

  return { version, releaseDate, commit }
}

const releaseMeta = resolveReleaseMetadata()

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(releaseMeta.version),
    __APP_RELEASE_DATE__: JSON.stringify(releaseMeta.releaseDate),
    __APP_COMMIT__: JSON.stringify(releaseMeta.commit),
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        docs: resolve(import.meta.dirname, 'docs/index.html'),
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'demo-cover.jpg'],
      manifest: {
        name: 'SoundFrame — Instagram Music Video Studio',
        short_name: 'SoundFrame',
        description:
          'Turn a photo and audio track into an Instagram-ready music player video with real audio-reactive EQ visualizers — 100% offline in your browser.',
        theme_color: '#0e0f12',
        background_color: '#0e0f12',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        categories: ['music', 'multimedia', 'photo', 'video'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff2}'],
        cleanupOutdatedCaches: true,
        navigateFallbackDenylist: [/\/docs(\/|$)/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
})
