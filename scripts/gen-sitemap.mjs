// Build-time sitemap generator.
// ----------------------------------------------------------------------------
// Writes app/public/sitemap.xml so it ships in the static build. Static routes
// are always included; dynamic routes (blog articles, portfolio projects,
// promotions, team members) are pulled from Supabase via the public REST API
// using the same VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY the app uses.
//
// This script must NEVER fail the build: any error falls back to the static
// routes and exits 0.
//
// Every page is listed in French and in English (/en/…), each URL naming both
// versions with hreflang alternates.
import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE_URL, STATIC_PAGES, englishPath } from './site-pages.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const OUT = resolve(root, 'app/public/sitemap.xml')

const ISO_DATE_LENGTH = 10

// Dynamic routes: Supabase table → URL prefix. RLS already restricts anon reads
// to visible rows, and we also filter visible=eq.1 for safety.
const DYNAMIC = [
  { table: 'articles', prefix: '/blogs' },
  { table: 'portfolio_items', prefix: '/portfolio' },
  { table: 'promotions', prefix: '/promotions' },
  { table: 'team_members', prefix: '/equipe' },
]

/** Read VITE_SUPABASE_* from process.env, falling back to a .env file. */
function loadEnv() {
  let url = process.env.VITE_SUPABASE_URL
  let key = process.env.VITE_SUPABASE_ANON_KEY
  if (url && key) return { url, key }
  for (const p of ['.env', 'app/.env']) {
    const file = resolve(root, p)
    if (!existsSync(file)) continue
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*(VITE_SUPABASE_URL|VITE_SUPABASE_ANON_KEY)\s*=\s*(.*)\s*$/)
      if (!m) continue
      const val = m[2].replace(/^["']|["']$/g, '').trim()
      if (m[1] === 'VITE_SUPABASE_URL') url ||= val
      else key ||= val
    }
  }
  return { url, key }
}

/** Visible rows of a content table, as { path, lastmod }. */
async function fetchPages(url, key, { table, prefix }) {
  const endpoint = `${url}/rest/v1/${table}?select=slug,created_at&visible=eq.1`
  const res = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
  if (!res.ok) throw new Error(`${table}: HTTP ${res.status}`)
  const rows = await res.json()
  return rows
    .filter(({ slug }) => slug)
    .map(({ slug, created_at }) => ({ path: `${prefix}/${slug}`, lastmod: created_at.slice(0, ISO_DATE_LENGTH) }))
}

function urlEntry(loc, alternates, lastmod) {
  return (
    `  <url>\n` +
    `    <loc>${SITE_URL}${loc}</loc>\n` +
    alternates.map(alternateLink).join('') +
    (lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : '') +
    `  </url>`
  )
}

function alternateLink({ hreflang, path }) {
  return `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${SITE_URL}${path}"/>\n`
}

/**
 * The French page and its English version, each listing both. The alternates name no
 * country, and English is the default for the other languages (INTERNATIONAL_LOCALE in
 * app/src/i18n/locales.ts).
 */
function bilingualEntries({ path: frenchPath, lastmod }) {
  const alternates = [
    { hreflang: 'fr', path: frenchPath },
    { hreflang: 'en', path: englishPath(frenchPath) },
    { hreflang: 'x-default', path: englishPath(frenchPath) },
  ]
  return [frenchPath, englishPath(frenchPath)].map((loc) => urlEntry(loc, alternates, lastmod))
}

async function main() {
  // Static pages carry no date: search engines distrust dates that change at every build.
  const pages = STATIC_PAGES.map((path) => ({ path }))

  const { url, key } = loadEnv()
  if (url && key) {
    for (const source of DYNAMIC) {
      try {
        const contentPages = await fetchPages(url, key, source)
        pages.push(...contentPages)
        console.log(`[sitemap] ${source.table}: ${contentPages.length} URLs`)
      } catch (err) {
        console.warn(`[sitemap] skip ${source.table}: ${err.message}`)
      }
    }
  } else {
    console.warn('[sitemap] VITE_SUPABASE_* missing — static routes only')
  }

  const entries = pages.flatMap(bilingualEntries)
  const out =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n` +
    entries.join('\n') +
    `\n</urlset>\n`

  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, out, 'utf8')
  console.log(`[sitemap] wrote ${entries.length} URLs (fr + en) → ${OUT}`)
}

main().catch((err) => {
  console.warn(`[sitemap] generation failed, keeping any existing file: ${err.message}`)
  process.exit(0)
})
