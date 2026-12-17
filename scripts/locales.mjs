// English URLs for the build scripts (sitemap, prerender). Mirrors
// app/src/i18n/locales.ts, reading the same segment list: the scripts run on
// plain Node and cannot import the app's TypeScript on every build host.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const EN_SEGMENTS = JSON.parse(
  readFileSync(resolve(__dirname, '../app/src/i18n/english-segments.json'), 'utf8'),
)

/** English URL of a French site path: "/grille-tarifaire" → "/en/pricing". */
export function englishPath(frenchPath) {
  const [first, ...rest] = frenchPath.split('/').filter(Boolean)
  if (!first) return '/en'
  return ['/en', EN_SEGMENTS[first] ?? first, ...rest].join('/')
}
