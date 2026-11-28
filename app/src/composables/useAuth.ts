import { ref, computed } from 'vue'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { identifyUser, resetIdentity } from '@/lib/analytics'

// Module-level singleton state, kept in sync with the Supabase session.
const session = ref<Session | null>(null)
const user = ref<User | null>(null)
const ready = ref(false)

let initPromise: Promise<void> | null = null

function applySession(nextSession: Session | null) {
  const previousUser = user.value
  session.value = nextSession
  user.value = nextSession?.user ?? null
  syncAnalyticsIdentity(previousUser, user.value)
}

// Token refreshes re-emit the same user: only a sign-in, sign-out or account
// switch changes who the analytics events belong to.
function syncAnalyticsIdentity(previousUser: User | null, nextUser: User | null) {
  if (previousUser?.id === nextUser?.id) return
  if (previousUser) resetIdentity()
  if (nextUser) identifyUser(nextUser.id, nextUser.email)
}

async function init() {
  const { data } = await supabase.auth.getSession()
  applySession(data.session)
  ready.value = true
}

function startInit() {
  if (initPromise) return initPromise
  initPromise = init().catch(() => {
    ready.value = true
  })
  // React to subsequent auth changes (login, logout, token refresh)
  supabase.auth.onAuthStateChange((_event, nextSession) => {
    applySession(nextSession)
    ready.value = true
  })
  return initPromise
}

// Kick off initialisation immediately on module load.
startInit()

export function useAuth() {
  // With a single shared credential, any authenticated user is an admin.
  const isAuthenticated = computed(() => !!session.value)
  const isAdmin = computed(() => !!user.value)

  async function login(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    applySession(data.session)
    return data.user
  }

  async function logout(): Promise<void> {
    await supabase.auth.signOut()
    applySession(null)
  }

  // Awaitable across navigation guards — resolves once Supabase has loaded the session.
  async function ensureSession(): Promise<User | null> {
    if (!ready.value) await startInit()
    return user.value
  }

  return { session, user, ready, isAdmin, isAuthenticated, login, logout, ensureSession }
}
