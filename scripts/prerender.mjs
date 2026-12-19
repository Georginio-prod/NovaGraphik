// Post-build prerenderer.
// ----------------------------------------------------------------------------
// The app is a client-rendered Vue SPA: search engines that don't execute JS
// (Bing, DuckDuckGo, some social crawlers) receive an empty shell. This script
// loads each route in a real headless browser AFTER `vite build`, lets the app
// render (content + unhead meta tags), and writes the resulting HTML back into
// dist/<route>/index.html so crawlers get fully-formed pages.
//
// It must NEVER fail the build: if Chromium/puppeteer is unavailable or a route
// errors, it logs a warning and exits 0 — the plain SPA still ships.
//
// Railway/nixpacks: install Chromium via nix and set PUPPETEER_EXECUTABLE_PATH
// + PUPPETEER_SKIP_DOWNLOAD=true (see nixpacks.toml).
// Vercel: uses @sparticuz/chromium (see resolveBrowserLaunchOptions).
import { createServer } from 'node:http'
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'node:fs'
import { dirname, resolve, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'
import { SITE_URL, STATIC_PAGES, englishPath } from './site-pages.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const DIST = resolve(root, 'app/dist')

const STATIC_ROUTES = [...STATIC_PAGES, ...STATIC_PAGES.map(englishPath)]

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml',
}

// Static server with SPA fallback: real assets are served from disk; any HTML
// route falls back to the base index.html so the SPA router renders it.
// Binds an OS-assigned ephemeral port (0) to avoid clashing with anything on
// the build host, and resolves to the chosen port.
function startServer(shell) {
  const server = createServer((req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost')
      const file = join(DIST, decodeURIComponent(url.pathname))
      if (extname(file) && existsSync(file) && statSync(file).isFile()) {
        res.setHeader('Content-Type', MIME[extname(file)] || 'application/octet-stream')
        res.end(readFileSync(file))
        return
      }
    } catch { /* fall through to SPA index */ }
    res.setHeader('Content-Type', 'text/html')
    res.end(shell)
  })
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      // Keep a permanent handler so a later socket error can't crash the process.
      server.on('error', () => {})
      resolve({ server, port: server.address().port })
    })
  })
}

// Routes = static marketing pages (both languages) + every URL of the built sitemap.
function collectRoutes() {
  const routes = new Set(STATIC_ROUTES)
  const sitemap = join(DIST, 'sitemap.xml')
  if (existsSync(sitemap)) {
    const xml = readFileSync(sitemap, 'utf8')
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const path = m[1].replace(SITE_URL, '') || '/'
      routes.add(path)
    }
  }
  return [...routes]
}

const DEFAULT_LAUNCH_ARGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']

// Pick the browser to prerender with:
//   1. PUPPETEER_EXECUTABLE_PATH or a Chromium on PATH (Railway installs one via nix);
//   2. on Vercel, @sparticuz/chromium: the build image lacks the shared libraries
//      (libnspr4, libnss3…) that puppeteer's own Chrome needs, and this build bundles
//      them. Keep its major version equal to the Chrome version puppeteer targets;
//   3. otherwise puppeteer's bundled browser (local development).
async function resolveBrowserLaunchOptions() {
  const systemChromium = findSystemChromium()
  if (systemChromium) return { headless: true, executablePath: systemChromium, args: DEFAULT_LAUNCH_ARGS }
  if (process.env.VERCEL) return resolveVercelChromium()
  return { headless: true, args: DEFAULT_LAUNCH_ARGS }
}

async function resolveVercelChromium() {
  const { default: chromium } = await import('@sparticuz/chromium')
  return { headless: 'shell', executablePath: await chromium.executablePath(), args: chromium.args }
}

function findSystemChromium() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) return process.env.PUPPETEER_EXECUTABLE_PATH
  const candidates = ['chromium', 'chromium-browser', 'google-chrome-stable', 'google-chrome']
  for (const bin of candidates) {
    try {
      const found = execSync(`command -v ${bin}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
      if (found) return found
    } catch { /* not on PATH */ }
  }
  return undefined
}

function outFile(route) {
  const clean = route === '/' ? '/index.html' : `${route.replace(/\/$/, '')}/index.html`
  return join(DIST, clean)
}

function writePage(route, html) {
  const dest = outFile(route)
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, html, 'utf8')
}

/**
 * Writes the pages that only hold the empty app:
 *   - spa.html, served by vercel.json for the dashboard and for content published
 *     since the build;
 *   - 404.html, which Vercel sends with a 404 status for any unknown URL;
 *   - every route, so that a page still opens if its prerendering fails.
 */
function writeShells(shell, routes) {
  writeFileSync(join(DIST, 'spa.html'), shell, 'utf8')
  writeFileSync(join(DIST, '404.html'), shell.replace('content="index, follow"', 'content="noindex"'), 'utf8')
  for (const route of routes) writePage(route, shell)
}

async function main() {
  if (!existsSync(join(DIST, 'index.html'))) {
    console.warn('[prerender] dist/index.html missing — run after `vite build`. Skipping.')
    return
  }

  const shell = readFileSync(join(DIST, 'index.html'), 'utf8')
  const routes = collectRoutes()
  writeShells(shell, routes)

  let puppeteer
  try {
    puppeteer = (await import('puppeteer')).default
  } catch {
    console.warn('[prerender] puppeteer not installed — skipping prerender (SPA still ships).')
    return
  }

  const { server, port } = await startServer(shell)
  console.log(`[prerender] ${routes.length} routes (server on :${port})`)

  const browser = await puppeteer.launch(await resolveBrowserLaunchOptions())

  let ok = 0
  for (const route of routes) {
    const page = await browser.newPage()
    try {
      await page.goto(`http://127.0.0.1:${port}${route}`, { waitUntil: 'networkidle0', timeout: 30000 })
      // Wait until the app has mounted real content into #app.
      await page.waitForFunction(
        () => {
          const app = document.getElementById('app')
          return app && app.children.length > 0 && app.innerText.trim().length > 0
        },
        { timeout: 15000 },
      ).catch(() => {})
      // Drop the boot splash so crawlers don't capture the spinner.
      await page.evaluate(() => document.getElementById('boot-loader')?.remove())
      writePage(route, await page.content())
      ok++
      console.log(`[prerender] ✓ ${route}`)
    } catch (err) {
      console.warn(`[prerender] ✗ ${route}: ${err.message}`)
    } finally {
      await page.close()
    }
  }

  await browser.close()
  server.close()
  console.log(`[prerender] done: ${ok}/${routes.length} pages`)
}

main().catch((err) => {
  console.warn(`[prerender] failed (build continues): ${err.message}`)
  process.exit(0)
})
