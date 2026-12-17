import { computed, ref } from 'vue'
import { api, type PortfolioItem } from '@/lib/api'
import { readCache, writeCache } from '@/lib/cache'
import { getLocale } from '@/i18n'
import { localizeRows } from '@/i18n/content'

const CACHE_KEY = 'portfolio:items'

/** Public portfolio projects in the current language, with their categories sorted by name. */
export function usePortfolio() {
  const rows = ref<PortfolioItem[]>(readCache<PortfolioItem[]>(CACHE_KEY) ?? [])
  const items = computed(() => localizeRows(rows.value, getLocale()))
  const categories = computed(() => [...new Set(items.value.map((item) => item.category).filter(Boolean))].sort())
  const loaded = ref(false)
  async function load() {
    try {
      const data = await api.get<{ items: PortfolioItem[] }>('/portfolio')
      rows.value = data.items
      writeCache(CACHE_KEY, data.items)
    } catch {
      // keep the cached projects
    } finally {
      loaded.value = true
    }
  }
  return { items, categories, loaded, load }
}
