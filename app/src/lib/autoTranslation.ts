import { supabase } from '@/lib/supabase'
import { captureError } from '@/lib/analytics'

// The English version of the CMS content is written on the server: the
// database asks the `translate-content` Edge Function after every save. From
// the dashboard, only the catch-up of everything still untranslated is needed.

const FUNCTION_NAME = 'translate-content'

interface TranslationReport {
  rows: number
  texts: number
}

/** Translates everything that has no English version yet, or an outdated one. */
export async function translateMissingContent(): Promise<TranslationReport> {
  const { data, error } = await supabase.functions.invoke<TranslationReport>(FUNCTION_NAME, { body: { all: true } })
  if (error) {
    captureError(error, { feature: 'auto_translation' })
    throw new Error(`Traduction des contenus manquants impossible : ${error.message}`)
  }
  return data ?? { rows: 0, texts: 0 }
}
