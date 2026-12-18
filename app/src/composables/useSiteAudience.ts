import { ref } from 'vue'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { captureError } from '@/lib/analytics'
import type { AudiencePeriod, SiteAudience } from '@/lib/audience'

// The `site-stats` Edge Function holds the PostHog key and answers signed-in
// admins only (see supabase/functions/site-stats).
const FUNCTION_NAME = 'site-stats'

// Admin: the public site's visitors and most viewed pages over a period.
export function useSiteAudience() {
  const audience = ref<SiteAudience | null>(null)
  const loading = ref(false)
  const error = ref('')

  async function load(days: AudiencePeriod) {
    loading.value = true
    error.value = ''
    try {
      audience.value = await fetchAudience(days)
    } catch (cause) {
      captureError(cause, { feature: 'site_audience' })
      error.value = `Statistiques indisponibles : ${(cause as Error).message}`
    } finally {
      loading.value = false
    }
  }

  return { audience, loading, error, load }
}

async function fetchAudience(days: AudiencePeriod): Promise<SiteAudience> {
  const { data, error } = await supabase.functions.invoke<SiteAudience>(FUNCTION_NAME, { body: { days } })
  if (error) throw new Error(await reasonOf(error))
  if (!data) throw new Error('réponse vide.')
  return data
}

/** The function's own message (« POSTHOG_PERSONAL_API_KEY manquant… ») rather than a bare status code. */
async function reasonOf(error: Error): Promise<string> {
  if (!(error instanceof FunctionsHttpError)) return error.message
  const body = await (error.context as Response).json().catch(() => null)
  return body?.error ?? error.message
}
