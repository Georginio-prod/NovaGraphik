// Supabase Edge Function: the public site's audience, for the dashboard's
// « Audience » panel. Reads PostHog endpoints (saved HogQL queries over
// the $pageview events of novagraphikvisu.com) and returns them in one shape.
//
// The PostHog personal API key can read the whole PostHog project, so it stays
// in this function's secrets and only a signed-in admin gets an answer.
//
// Deploy (it checks its callers itself):
//   supabase functions deploy site-stats --project-ref <ref> --no-verify-jwt
//   supabase secrets set POSTHOG_PERSONAL_API_KEY=phx_xxx --project-ref <ref>
// The key needs the `endpoint:read` and `query:read` scopes.

import { createClient } from 'npm:@supabase/supabase-js@^2.106.2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const POSTHOG_API_HOST = Deno.env.get('POSTHOG_API_HOST') ?? 'https://us.posthog.com'
const POSTHOG_PROJECT_ID = Deno.env.get('POSTHOG_PROJECT_ID') ?? '724817'

// Pinned versions: editing an endpoint's query in PostHog cuts a new version,
// which only reaches the dashboard once its number is bumped here.
const ENDPOINTS = {
  totals: { name: 'nova_audience_totals', version: 1 },
  daily: { name: 'nova_audience_daily', version: 1 },
  topPages: { name: 'nova_audience_top_pages', version: 1 },
  countries: { name: 'nova_audience_countries', version: 1 },
  hourly: { name: 'nova_audience_hourly', version: 1 },
} as const

// The one-day period is drawn hour by hour (the last 24 hours), the others day by day.
const ONE_DAY = 1
const PERIODS_IN_DAYS = [ONE_DAY, 7, 30, 90]
const DEFAULT_PERIOD_IN_DAYS = 30

type Cell = string | number | null

interface EndpointResult {
  columns: string[]
  results: Cell[][]
}

class RequestError extends Error {}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    if (!(await isSignedIn(req))) return json({ error: 'Connexion requise.' }, 401)
    const days = periodOf(await req.json().catch(() => ({})))
    return json(await readAudience(days))
  } catch (error) {
    console.error('[site-stats]', error)
    const status = error instanceof RequestError ? 400 : 502
    return json({ error: error instanceof Error ? error.message : String(error) }, status)
  }
})

async function isSignedIn(req: Request): Promise<boolean> {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return false
  const auth = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!)
  const { data } = await auth.auth.getUser(token)
  return Boolean(data.user)
}

function periodOf(body: { days?: unknown }): number {
  const days = body.days ?? DEFAULT_PERIOD_IN_DAYS
  if (!PERIODS_IN_DAYS.includes(days as number)) {
    throw new RequestError(`Période inconnue : choisissez ${PERIODS_IN_DAYS.join(', ')} jours.`)
  }
  return days as number
}

async function readAudience(days: number) {
  const apiKey = Deno.env.get('POSTHOG_PERSONAL_API_KEY')
  if (!apiKey) throw new Error('POSTHOG_PERSONAL_API_KEY manquant dans les secrets de la fonction.')

  const period = { lookback_days: days }
  const isOneDay = days === ONE_DAY
  const [totals, timeline, topPages, countries] = await Promise.all([
    runEndpoint(apiKey, ENDPOINTS.totals, period),
    isOneDay ? runEndpoint(apiKey, ENDPOINTS.hourly) : runEndpoint(apiKey, ENDPOINTS.daily, period),
    runEndpoint(apiKey, ENDPOINTS.topPages, period),
    runEndpoint(apiKey, ENDPOINTS.countries, period),
  ])
  const [total] = rowsOf(totals)
  const timelineRows = rowsOf(timeline)
  return {
    days,
    totals: {
      visitors: Number(total?.visitors ?? 0),
      pageviews: Number(total?.pageviews ?? 0),
      sessions: Number(total?.sessions ?? 0),
      previousVisitors: Number(total?.previous_visitors ?? 0),
      previousPageviews: Number(total?.previous_pageviews ?? 0),
    },
    daily: isOneDay
      ? []
      : timelineRows.map((row) => ({
          day: String(row.day),
          visitors: Number(row.visitors),
          pageviews: Number(row.pageviews),
        })),
    hourly: isOneDay
      ? timelineRows.map((row) => ({
          hour: String(row.hour),
          visitors: Number(row.visitors),
          pageviews: Number(row.pageviews),
        }))
      : [],
    pages: rowsOf(topPages).map((row) => ({
      path: String(row.path ?? '/'),
      pageviews: Number(row.pageviews),
      visitors: Number(row.visitors),
    })),
    // GeoIP gives no country for some visitors (VPN, unknown address): code null.
    countries: rowsOf(countries).map((row) => ({
      countryCode: row.country_code === null ? null : String(row.country_code),
      visitors: Number(row.visitors),
      pageviews: Number(row.pageviews),
    })),
  }
}

async function runEndpoint(
  apiKey: string,
  { name, version }: { name: string; version: number },
  variables: Record<string, number> = {},
): Promise<EndpointResult> {
  const url = `${POSTHOG_API_HOST}/api/projects/${POSTHOG_PROJECT_ID}/endpoints/${name}/run?version=${version}`
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ variables }),
  })
  if (!response.ok) {
    throw new Error(`PostHog a refusé ${name} (${response.status}) : ${await response.text()}`)
  }
  return (await response.json()) as EndpointResult
}

/** PostHog answers with rows as arrays: name each cell after its column. */
function rowsOf({ columns, results }: EndpointResult): Record<string, Cell>[] {
  return results.map((row) => Object.fromEntries(columns.map((column, index) => [column, row[index]])))
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}
