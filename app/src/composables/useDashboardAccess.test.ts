import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

const auth = vi.hoisted(() => ({ hasSession: true, token: 'token-1' }))
const levels = vi.hoisted(() => ({ isVerified: false, isEnrolled: false }))
const database = vi.hoisted(() => ({ isAdmin: true, calls: 0 }))

vi.mock('@/composables/useAuth', () => ({
  useAuth: () => ({
    ensureSession: async () => (auth.hasSession ? { id: 'user-1' } : null),
    session: ref({ access_token: auth.token }),
  }),
}))
vi.mock('@/lib/mfa', () => ({ readAssuranceLevels: async () => ({ ...levels }) }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: async () => {
      database.calls += 1
      return { data: database.isAdmin, error: null }
    },
  },
}))

const { useDashboardAccess } = await import('./useDashboardAccess')

// Each test opens a new session: the admin check cached for the previous one does not apply.
let sessionCount = 0

beforeEach(() => {
  sessionCount += 1
  Object.assign(auth, { hasSession: true, token: `token-${sessionCount}` })
  Object.assign(levels, { isVerified: false, isEnrolled: false })
  Object.assign(database, { isAdmin: true, calls: 0 })
})

describe('nextStep', () => {
  it('asks for the password without a session', async () => {
    auth.hasSession = false
    expect(await useDashboardAccess().nextStep()).toBe('password')
  })

  it('asks to turn on double authentication when the account has none', async () => {
    expect(await useDashboardAccess().nextStep()).toBe('enroll')
  })

  it('asks for the code when double authentication is on but not passed', async () => {
    levels.isEnrolled = true
    expect(await useDashboardAccess().nextStep()).toBe('verify')
  })

  it('lets in a session that passed double authentication', async () => {
    Object.assign(levels, { isEnrolled: true, isVerified: true })
    expect(await useDashboardAccess().nextStep()).toBe('granted')
  })
})

describe('hasAccess', () => {
  it('refuses a session that has not passed double authentication, without asking the database', async () => {
    expect(await useDashboardAccess().hasAccess()).toBe(false)
    expect(database.calls).toBe(0)
  })

  it('refuses a verified account that is not listed as admin', async () => {
    Object.assign(levels, { isEnrolled: true, isVerified: true })
    database.isAdmin = false
    expect(await useDashboardAccess().hasAccess()).toBe(false)
  })

  it('asks the database once per session token', async () => {
    Object.assign(levels, { isEnrolled: true, isVerified: true })
    const { hasAccess } = useDashboardAccess()
    expect(await hasAccess()).toBe(true)
    expect(await hasAccess()).toBe(true)
    expect(database.calls).toBe(1)
  })
})
