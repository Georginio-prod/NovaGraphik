import { ref } from 'vue'
import { invokeEdgeFunction } from '@/lib/edgeFunctions'
import { captureError } from '@/lib/analytics'
import type { AudiencePeriod, SiteAudience } from '@/lib/audience'

// The `site-stats` Edge Function holds the PostHog key and answers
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

function fetchAudience(days: AudiencePeriod): Promise<SiteAudience> {
  return invokeEdgeFunction<SiteAudience>(FUNCTION_NAME, { days })
}
