// Who may call an admin Edge Function: the database answers, with the same
// rules as the dashboard (public.is_admin / public.is_owner, migration
// 20261218090000_admin_access.sql): listed in `admins`, double authentication
// validated once enabled.

import { createClient } from 'npm:@supabase/supabase-js@^2.106.2'

type AccessCheck = 'is_admin' | 'is_owner'

// PostgREST answers PGRST3xx when the caller's token is missing, expired or invalid.
const INVALID_TOKEN_CODE_PREFIX = 'PGRST3'

export function isAdminRequest(req: Request): Promise<boolean> {
  return callerPasses(req, 'is_admin')
}

export function isOwnerRequest(req: Request): Promise<boolean> {
  return callerPasses(req, 'is_owner')
}

async function callerPasses(req: Request, check: AccessCheck): Promise<boolean> {
  const authorization = req.headers.get('Authorization')
  if (!authorization) return false

  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false },
  })
  const { data, error } = await asCaller.rpc(check)
  if (error?.code?.startsWith(INVALID_TOKEN_CODE_PREFIX)) return false
  if (error) throw new Error(`Vérification de l'accès impossible : ${error.message}`)
  return data === true
}
