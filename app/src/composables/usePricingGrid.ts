import { computed } from 'vue'
import { getLocale } from '@/i18n'
import { DEFAULT_LOCALE } from '@/i18n/locales'
import type { PricingFormula, PricingItem } from '@/lib/api'
import { completePricingGrid } from '@/lib/pricingGrid'
import { usePricingFormulas, usePricingItems } from './useEditable'

/**
 * The public price list, completed for the calculator (see lib/pricingGrid): the
 * pricing page and the list attached to a quote request read the same prestations.
 */
export function usePricingGrid() {
  const { frenchItems: rows, loaded, load: loadRows } = usePricingItems()
  const { frenchItems: formulas, load: loadFormulas } = usePricingFormulas()
  const load = () => Promise.all([loadRows(), loadFormulas()])
  const inLocale = (locale: typeof DEFAULT_LOCALE | ReturnType<typeof getLocale>) =>
    completePricingGrid(rows.value as readonly PricingItem[], locale, formulas.value as readonly PricingFormula[])
  const items = computed(() => inLocale(getLocale()))
  const frenchItems = computed(() => inLocale(DEFAULT_LOCALE))
  return { items, frenchItems, loaded, load }
}
