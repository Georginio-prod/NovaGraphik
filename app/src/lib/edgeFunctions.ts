import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

/**
 * Calls one of the project's Edge Functions with the signed-in admin's session.
 * A refusal throws with the function's own message (« Adresse e-mail invalide. »)
 * rather than a bare status code.
 */
export async function invokeEdgeFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body })
  if (error) throw new Error(await reasonOf(error))
  if (!data) throw new Error('réponse vide.')
  return data
}

async function reasonOf(error: Error): Promise<string> {
  if (!(error instanceof FunctionsHttpError)) return error.message
  const body = await (error.context as Response).json().catch(() => null)
  return body?.error ?? error.message
}
