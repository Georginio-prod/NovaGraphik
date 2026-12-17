import { computed, ref } from 'vue'
import { api, type TeamMember } from '@/lib/api'
import { readCache, writeCache } from '@/lib/cache'
import { getLocale } from '@/i18n'
import { localizeRows } from '@/i18n/content'

/** Public team members, in the current language. */
export function useTeam() {
  const rows = ref<TeamMember[]>(readCache<TeamMember[]>('team') ?? [])
  const members = computed(() => localizeRows(rows.value, getLocale()))
  const loaded = ref(false)
  async function load() {
    try {
      const data = await api.get<{ members: TeamMember[] }>('/team')
      rows.value = data.members
      writeCache('team', data.members)
    } catch {
      // keep the cached members
    } finally {
      loaded.value = true
    }
  }
  return { members, loaded, load }
}
