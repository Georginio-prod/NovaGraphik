import { computed, ref } from 'vue'
import { api, type PortfolioItem } from '@/lib/api'
import { readCache, writeCache } from '@/lib/cache'
import { getLocale } from '@/i18n'
import { localizeRows } from '@/i18n/content'

const CACHE_KEY = 'portfolio:items'

// The team's personal portfolios are entered among the projects in
// /espace-nova/portfolio, under the "Portfolio" category (in French). The site shows
// them apart, under "Nos portfolios", and keeps them out of the projects.
const PERSONAL_PORTFOLIO_CATEGORY = 'portfolio'
const isPersonalPortfolio = (row: PortfolioItem) => row.category.trim().toLowerCase() === PERSONAL_PORTFOLIO_CATEGORY

/**
 * Public projects in the current language, with their categories sorted by
 * name, and the team's personal portfolios apart.
 */
export function usePortfolio() {
  const rows = ref<PortfolioItem[]>(readCache<PortfolioItem[]>(CACHE_KEY) ?? [])
  const localized = computed(() => localizeRows(rows.value, getLocale()))
  const portfolioIds = computed(() => new Set(rows.value.filter(isPersonalPortfolio).map(({ id }) => id)))
  const items = computed(() => localized.value.filter(({ id }) => !portfolioIds.value.has(id)))
  const portfolios = computed(() => localized.value.filter(({ id }) => portfolioIds.value.has(id)))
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
  return { items, portfolios, categories, loaded, load }
}
