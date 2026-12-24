import { computed, readonly, ref } from 'vue'
import { api } from '@/lib/api'
import { readCache, writeCache } from '@/lib/cache'
import { getLocale } from '@/i18n'
import { localizeRows, type Translatable } from '@/i18n/content'
import { completeArticles } from '@/lib/blog'
import { completePartners } from '@/lib/partners'
import type {
  NavItem,
  Service,
  Article,
  Partner,
  Testimonial,
  PricingItem,
  PricingFormula,
  Promotion,
  FaqItem,
  Review,
} from '@/lib/api'

/**
 * Generic factory: returns a singleton composable that loads `items` from a
 * public endpoint and caches them. All editable public sections (nav, services,
 * blogs, partners, etc.) consume one of these in their components. `items` are
 * shown in the current language: switching language needs no refetch.
 * `frenchItems` are the rows as stored, for logic that reads the French text
 * (such as sorting articles by their French date).
 */
function makeLoader<T extends Translatable>(path: string) {
  // Hydrate instantly from the last cached payload (stale-while-revalidate).
  const rows = ref<T[]>(readCache<T[]>(path) ?? [])
  const items = computed(() => localizeRows(rows.value, getLocale()))
  const loaded = ref(false)
  async function load() {
    try {
      const data = await api.get<{ items: T[] }>(path)
      rows.value = data.items || []
      writeCache(path, rows.value)
    } catch {
      // keep previous (stale cache or last successful fetch)
    } finally {
      loaded.value = true
    }
    return items.value
  }
  const frenchItems = readonly(rows)
  return () => ({ items, frenchItems, loaded, load })
}

export const useNav = makeLoader<NavItem>('/nav')
export const useServices = makeLoader<Service>('/services')
export const useTestimonials = makeLoader<Testimonial>('/testimonials')
export const usePricingItems = makeLoader<PricingItem>('/pricing-items')
export const usePricingFormulas = makeLoader<PricingFormula>('/pricing-formulas')
export const usePromotions = makeLoader<Promotion>('/promotions')
export const useFaq = makeLoader<FaqItem>('/faq')
export const useReviews = makeLoader<Review>('/reviews')

const useStoredArticles = makeLoader<Article>('/articles')

/** The dashboard's articles, completed with those kept in the code. */
export function useArticles() {
  const { frenchItems: stored, loaded, load } = useStoredArticles()
  const frenchItems = computed(() => completeArticles(stored.value))
  const items = computed(() => localizeRows(frenchItems.value, getLocale()))
  return { items, frenchItems, loaded, load }
}

const useStoredPartners = makeLoader<Partner>('/partners')

/** The dashboard's partners, completed with those kept in the code. */
export function usePartners() {
  const { items: stored, loaded, load } = useStoredPartners()
  const items = computed(() => completePartners(stored.value))
  return { items, loaded, load }
}
