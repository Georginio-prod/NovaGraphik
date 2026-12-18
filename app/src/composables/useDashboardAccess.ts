import { supabase } from '@/lib/supabase'
import { readAssuranceLevels } from '@/lib/mfa'
import { useAuth } from '@/composables/useAuth'

// Who gets into the dashboard: an account listed as admin in the database,
// whose session has passed double authentication. The database enforces the
// same rule on every read and write (public.is_admin); this only routes the
// admin to the step they still have to take.

/** What the visitor must do next: sign in, turn on double authentication, type a code, or nothing. */
export type AccessStep = 'password' | 'enroll' | 'verify' | 'granted'

// The database is asked once per session token, not on every page.
let checkedAdmin: { key: string; isAdmin: boolean } | null = null

export function useDashboardAccess() {
  const { ensureSession, session } = useAuth()

  async function nextStep(): Promise<AccessStep> {
    if (!(await ensureSession())) return 'password'
    const { isVerified, isEnrolled } = await readAssuranceLevels()
    if (isVerified) return 'granted'
    return isEnrolled ? 'verify' : 'enroll'
  }

  async function hasAccess(): Promise<boolean> {
    return (await nextStep()) === 'granted' && (await isListedAdmin())
  }

  async function isListedAdmin(): Promise<boolean> {
    const key = session.value?.access_token ?? ''
    if (checkedAdmin?.key !== key) checkedAdmin = { key, isAdmin: await askDatabase() }
    return checkedAdmin.isAdmin
  }

  return { nextStep, hasAccess }
}

async function askDatabase(): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  if (error) throw new Error(`Vérification de l’accès impossible : ${error.message}`)
  return data === true
}
