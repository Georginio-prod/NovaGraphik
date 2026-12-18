import { ref } from 'vue'
import { invokeEdgeFunction } from '@/lib/edgeFunctions'
import { captureError } from '@/lib/analytics'

// The people who can open the dashboard (page « Accès »). The `manage-admins`
// Edge Function holds the service key: every admin sees the list, only the
// owner invites and removes (see supabase/functions/manage-admins).
const FUNCTION_NAME = 'manage-admins'

export interface AdminAccount {
  userId: string
  email: string
  role: 'owner' | 'admin'
  createdAt: string
  /** Has chosen a password and turned on double authentication. */
  isActive: boolean
}

interface AdminList {
  admins: AdminAccount[]
  canManage: boolean
}

export function useAdminTeam() {
  const admins = ref<AdminAccount[]>([])
  const canManage = ref(false)
  const loading = ref(false)
  const error = ref('')

  async function attempt(feature: string, action: () => Promise<void>): Promise<boolean> {
    error.value = ''
    try {
      await action()
      return true
    } catch (cause) {
      captureError(cause, { feature })
      error.value = (cause as Error).message
      return false
    }
  }

  async function load() {
    loading.value = true
    await attempt('admin_team_list', async () => {
      const list = await call<AdminList>({ action: 'list' })
      admins.value = list.admins
      canManage.value = list.canManage
    })
    loading.value = false
  }

  /** Adds the admin, or e-mails a fresh link to one already listed. */
  function invite(email: string): Promise<boolean> {
    return attempt('admin_team_invite', async () => {
      const { admin } = await call<{ admin: AdminAccount }>({ action: 'invite', email })
      admins.value = [...admins.value.filter((known) => known.userId !== admin.userId), admin]
    })
  }

  function remove(userId: string): Promise<boolean> {
    return attempt('admin_team_remove', async () => {
      await call({ action: 'remove', userId })
      admins.value = admins.value.filter((admin) => admin.userId !== userId)
    })
  }

  return { admins, canManage, loading, error, load, invite, remove }
}

function call<T = unknown>(body: Record<string, string>): Promise<T> {
  return invokeEdgeFunction<T>(FUNCTION_NAME, body)
}
