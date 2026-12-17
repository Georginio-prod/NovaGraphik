// Supabase Edge Function: writes the automatic English version of CMS rows.
//
// Two callers:
//  • the database itself, after every insert or update of a CMS row (trigger
//    `request_auto_translation`, see migrations/20261216090000_auto_translation_trigger.sql),
//    with { table, record }: whatever wrote the row (dashboard, script, SQL),
//    its English follows;
//  • « Traduire les contenus manquants » in the dashboard, with { all: true }.
// Only the texts that have no translation yet, or whose French changed, go to
// DeepL; the result lands in the row's `i18n_auto` column
// (see ../_shared/auto-translation.ts).
//
// Deploy (it checks its callers itself):
//   supabase functions deploy translate-content --project-ref <ref> --no-verify-jwt
//   supabase secrets set DEEPL_API_KEY=xxx:fx --project-ref <ref>

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@^2.106.2'
import {
  AUTO_TRANSLATED_TABLES,
  type AutoTranslations,
  type Row,
  type SourceText,
  buildAutoTranslations,
  isAutoTranslatedTable,
  isUpToDate,
  sourceTexts,
  textsToTranslate,
} from '../_shared/auto-translation.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const WEBHOOK_SECRET_HEADER = 'x-translate-secret'

// The dashboard saves while the admin types: a row is translated once its
// texts have stayed the same for this long.
const QUIET_DELAY_MS = 4000

// DeepL API Free keys end in ":fx" and have their own host.
const DEEPL_FREE_KEY_SUFFIX = ':fx'
const DEEPL_FREE_URL = 'https://api-free.deepl.com/v2/translate'
const DEEPL_PRO_URL = 'https://api.deepl.com/v2/translate'
// DeepL takes at most 50 texts per request.
const DEEPL_MAX_TEXTS = 50
// Not translated, but helps DeepL choose its words.
const DEEPL_CONTEXT =
  'Website of Nova Graphik Visu, a visual communication agency in Lomé, Togo: branding, print, digital and motion design.'

// The site never shows an em dash (house style).
const EM_DASH_BETWEEN_WORDS = /\s+—\s+/g
const EM_DASH = /—/g

interface DeeplResponse {
  translations: { text: string }[]
}

/** From the database trigger: the row as it was just written. */
interface RowChange {
  table: string
  record: Row
}

interface Report {
  rows: number
  texts: number
}

class TranslationError extends Error {}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const db = serviceClient()
  try {
    const body = await req.json()
    if (await isFromDatabase(db, req)) return json(await translateChange(db, body as RowChange))
    if (await isSignedIn(db, req)) return json(await translateEverything(db))
    return json({ error: 'Connexion requise.' }, 401)
  } catch (error) {
    console.error('[translate-content]', error)
    const status = error instanceof TranslationError ? 400 : 500
    return json({ error: error instanceof Error ? error.message : String(error) }, status)
  }
})

async function isFromDatabase(db: SupabaseClient, req: Request): Promise<boolean> {
  const candidate = req.headers.get(WEBHOOK_SECRET_HEADER)
  if (!candidate) return false
  const { data, error } = await db.rpc('is_translation_webhook_secret', { candidate })
  if (error) throw new Error(`Vérification du déclencheur impossible : ${error.message}`)
  return data === true
}

async function isSignedIn(db: SupabaseClient, req: Request): Promise<boolean> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return false
  const { data } = await db.auth.getUser(token)
  return Boolean(data.user)
}

/** Translates the row once the admin has stopped editing it. */
async function translateChange(db: SupabaseClient, { table, record }: RowChange): Promise<Report> {
  if (!isAutoTranslatedTable(table) || !Number.isInteger(record?.id)) {
    throw new TranslationError('Précisez { table, record }.')
  }
  await sleep(QUIET_DELAY_MS)
  const row = await readRow(db, table, record.id as number)
  const isLatestChange = row !== undefined && haveSameTexts(table, record, row)
  if (!isLatestChange) return { rows: 0, texts: 0 } // The newer change brings its own call.
  return reportOf([await translateRow(db, table, row)])
}

async function translateEverything(db: SupabaseClient): Promise<Report> {
  const translatedTexts: (number | undefined)[] = []
  for (const table of AUTO_TRANSLATED_TABLES) {
    for (const row of await readRows(db, table)) translatedTexts.push(await translateRow(db, table, row))
  }
  return reportOf(translatedTexts)
}

/** Updates the row's `i18n_auto` when it is out of date; returns how many texts went to DeepL. */
async function translateRow(db: SupabaseClient, table: string, row: Row): Promise<number | undefined> {
  const auto = (row.i18n_auto ?? {}) as AutoTranslations
  const texts = sourceTexts(table, row)
  if (isUpToDate(texts, auto)) return undefined

  const missing = textsToTranslate(texts, auto)
  const translated = await translateTexts(missing)
  const next = buildAutoTranslations(texts, auto, translated)
  const { error } = await db.from(table).update({ i18n_auto: next }).eq('id', row.id)
  if (error) throw new Error(`Enregistrement de ${table} #${row.id} impossible : ${error.message}`)
  return missing.length
}

/** path → English text, for each French text. */
async function translateTexts(texts: SourceText[]): Promise<Map<string, string>> {
  if (texts.length === 0) return new Map()
  const english = await askDeepl(texts.map((text) => text.french))
  return new Map(texts.map((text, index) => [text.path, withoutEmDash(english[index])]))
}

async function askDeepl(french: string[]): Promise<string[]> {
  const apiKey = Deno.env.get('DEEPL_API_KEY')
  if (!apiKey) throw new Error('DEEPL_API_KEY manquant dans les secrets de la fonction.')

  const english: string[] = []
  for (let start = 0; start < french.length; start += DEEPL_MAX_TEXTS) {
    english.push(...(await translateBatch(apiKey, french.slice(start, start + DEEPL_MAX_TEXTS))))
  }
  return english
}

async function translateBatch(apiKey: string, french: string[]): Promise<string[]> {
  const response = await fetch(deeplUrl(apiKey), {
    method: 'POST',
    headers: { Authorization: `DeepL-Auth-Key ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: french,
      source_lang: 'FR',
      target_lang: 'EN-US',
      context: DEEPL_CONTEXT,
      preserve_formatting: true,
    }),
  })
  if (!response.ok) throw new Error(`DeepL a refusé la traduction (${response.status}) : ${await response.text()}`)

  const { translations } = (await response.json()) as DeeplResponse
  if (translations?.length !== french.length) {
    throw new Error(`Réponse de DeepL incomplète (${french.length} textes attendus).`)
  }
  return translations.map((translation) => translation.text)
}

function deeplUrl(apiKey: string): string {
  return apiKey.endsWith(DEEPL_FREE_KEY_SUFFIX) ? DEEPL_FREE_URL : DEEPL_PRO_URL
}

function withoutEmDash(text: string): string {
  return text.replace(EM_DASH_BETWEEN_WORDS, ', ').replace(EM_DASH, '-')
}

async function readRows(db: SupabaseClient, table: string): Promise<Row[]> {
  const { data, error } = await db.from(table).select('*')
  if (error) throw new Error(`Lecture de ${table} impossible : ${error.message}`)
  return (data ?? []) as Row[]
}

async function readRow(db: SupabaseClient, table: string, id: number): Promise<Row | undefined> {
  const { data, error } = await db.from(table).select('*').eq('id', id).limit(1)
  if (error) throw new Error(`Lecture de ${table} #${id} impossible : ${error.message}`)
  return (data ?? [])[0] as Row | undefined
}

function haveSameTexts(table: string, before: Row, after: Row): boolean {
  return JSON.stringify(sourceTexts(table, before)) === JSON.stringify(sourceTexts(table, after))
}

function reportOf(translatedTexts: (number | undefined)[]): Report {
  const updated = translatedTexts.filter((count): count is number => count !== undefined)
  return { rows: updated.length, texts: updated.reduce((sum, count) => sum + count, 0) }
}

/** Reads and writes every CMS row: callers are checked before any use. */
function serviceClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}
