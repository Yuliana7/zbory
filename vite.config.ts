import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { APP_URL, buildReminderIcs, reminderFile, reminderTimes } from './src/utils/reminder'
import insights from './src/i18n/locales/uk/insights.json'

// Where the site lives. Cloudflare Pages serves it at the root of its own address; the old GitHub Pages
// copy, kept only to tell people about the move, is built with ZBORY_BASE=/zbory/. The manifest's
// start_url/scope/icon paths must be prefixed with it explicitly, since vite-plugin-pwa does not
// auto-derive them from `base` (only the manifest link + precached asset URLs get that treatment).
const BASE = process.env.ZBORY_BASE || '/'

// Cloudflare Web Analytics: page visits only, no cookies, nothing about jars or donors. Off unless the
// site token (public, it is in the page) is given at build time; anything but letters and digits is refused.
const BEACON_TOKEN = process.env.CF_BEACON_TOKEN?.trim() ?? ''
if (BEACON_TOKEN && !/^[A-Za-z0-9]+$/.test(BEACON_TOKEN)) throw new Error('CF_BEACON_TOKEN must be letters and digits only')

// iPhones only offer «Add to Calendar» for a calendar file at a real https address (a data: link is
// blocked outright and the share sheet just files it away), and the site has no server to make one,
// so one file per selectable time is built ahead of time.
function reminderFiles(): Plugin {
  const icsFor = (time: string) =>
    buildReminderIcs({ time, title: insights.reminder.event, details: insights.reminder.details, url: APP_URL, now: new Date(2026, 0, 1) })
  return {
    name: 'reminder-files',
    generateBundle() {
      for (const time of reminderTimes()) this.emitFile({ type: 'asset', fileName: reminderFile(time), source: icsFor(time) })
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const time = reminderTimes().find((t) => req.url?.endsWith(reminderFile(t)))
        if (!time) return next()
        res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
        res.end(icsFor(time))
      })
    },
  }
}

// The in-app guide reads docs/USER_GUIDE.uk.md, and its screenshots are served from guide/: copied there at
// build time, served from docs/screenshots in dev. They are not precached (5+ MB), only kept once seen.
function guideScreenshots(): Plugin {
  const dir = 'docs/screenshots'
  return {
    name: 'guide-screenshots',
    generateBundle() {
      for (const file of readdirSync(dir).filter((f) => f.endsWith('.jpg'))) this.emitFile({ type: 'asset', fileName: `guide/${file}`, source: readFileSync(`${dir}/${file}`) })
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = /\/guide\/([\w-]+\.jpg)$/.exec(req.url ?? '')
        if (!m) return next()
        try {
          const body = readFileSync(`${dir}/${m[1]}`)
          res.setHeader('Content-Type', 'image/jpeg')
          res.end(body)
        } catch {
          res.statusCode = 404
          res.end()
        }
      })
    },
  }
}

// What the page may load and run, for the built site only (the dev server runs inline scripts of its
// own). The app talks to Monobank and the jar lookup Worker and nothing else, and its fonts and images are
// its own or the user's (data: and blob:). So even if a donor's comment or a doctored backup ever made it
// into the page as markup or a style, it could not run a script or send anything anywhere. GitHub Pages
// can't send headers, so it goes in a meta tag; inline style attributes stay allowed, the cards use them.
// Cloudflare Pages can, so the root build also writes _headers: the same policy, plus what a meta tag
// can't say (no framing by other sites) and a few standard hardening headers.
function contentSecurityPolicy(): Plugin {
  let policy = ''
  let outDir = 'dist'
  return {
    name: 'content-security-policy',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    transformIndexHtml(html) {
      if (BEACON_TOKEN) {
        html = html.replace('</body>', `  <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "${BEACON_TOKEN}"}'></script>\n  </body>`)
      }
      const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)
      policy = [
        "default-src 'self'",
        `script-src 'self' ${inline.join(' ')}${BEACON_TOKEN ? ' https://static.cloudflareinsights.com' : ''}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        `connect-src 'self' data: blob: https://api.monobank.ua https://zbory-jar-lookup.zbory.workers.dev${BEACON_TOKEN ? ' https://cloudflareinsights.com' : ''}`,
        "worker-src 'self'",
        "manifest-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'none'",
      ].join('; ')
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`)
    },
    writeBundle() {
      if (BASE !== '/') return
      const headers = [
        '/*',
        `  Content-Security-Policy: ${policy}; frame-ancestors 'none'`,
        '  X-Frame-Options: DENY',
        '  X-Content-Type-Options: nosniff',
        '  Referrer-Policy: no-referrer',
        '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        '',
      ].join('\n')
      writeFileSync(join(outDir, '_headers'), headers)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version),
    // set on the old GitHub Pages copy: it shows where the app went
    __MOVED_TO__: JSON.stringify(process.env.ZBORY_MOVED_TO ?? ''),
  },
  plugins: [
    react(),
    reminderFiles(),
    guideScreenshots(),
    contentSecurityPolicy(),
    VitePWA({
      registerType: 'prompt',
      devOptions: {
        enabled: true,
        navigateFallback: 'index.html',
        // In dev the plugin generates a stub service worker into dev-dist/ and then
        // globs that same folder for files to precache; it only holds the generated
        // worker files (which are excluded), so workbox warned that the pattern
        // "doesn't match any files". This adds an empty placeholder so it does.
        // Dev-only — the production build is unaffected.
        suppressWarnings: true
      },
      includeAssets: ['icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
      manifest: {
        name: 'Zbory - Аналітика Збору Коштів',
        short_name: 'Zbory',
        description: 'Інструмент для аналізу та візуалізації статистики благодійних зборів',
        theme_color: '#4F46E5',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: BASE,
        start_url: `${BASE}?source=pwa`,
        icons: [
          {
            src: `${BASE}icon.svg`,
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: `${BASE}pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: `${BASE}pwa-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: `${BASE}pwa-maskable-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        categories: ['productivity']
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // the optional card fonts (everything but Inter) are cached when a card first uses one,
        // not with every install
        globIgnores: ['**/fonts/{montserrat,nunito,playfair,oswald,caveat}-*.woff2'],
        navigateFallback: `${BASE}index.html`,
        // a link to a reminder must reach the file, not the app shell
        navigateFallbackDenylist: [/\/reminders\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }: { url: URL }) => /\/fonts\/(montserrat|nunito|playfair|oswald|caveat)-[\w-]+\.woff2$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'card-fonts', expiration: { maxEntries: 20 }, cacheableResponse: { statuses: [0, 200] } }
          },
          // the guide's screenshots: fetched when a chapter is opened, then there offline too
          {
            urlPattern: ({ url }: { url: URL }) => /\/guide\/[\w-]+\.jpg$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'guide-screenshots', expiration: { maxEntries: 60 }, cacheableResponse: { statuses: [0, 200] } }
          },
          // Google Fonts - cache first
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 365 days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          // Google Fonts CDN - cache first
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ],
        skipWaiting: false,
        clientsClaim: true
      }
    })
  ],
})