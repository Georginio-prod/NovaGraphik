import type { PricingFormula } from './api'
import { COVERAGE_PLANS, type CoverageOptionId, type CoveragePlan } from './coverage'
import { MOTION_ROW_ID, designPlanRowId, type GridItem } from './pricingGrid'
import { formatAmount, parsePrice } from './quote'
import { messagesFor } from '@/i18n'
import type { Locale } from '@/i18n/locales'

// The packages the pricing hero runs through: design (written in the dashboard),
// then motion design, then event coverage. Each one is a row of the calculator,
// where the client adjusts it.

export type FormulaFamily = 'design' | 'motion' | 'coverage'

export interface HeroFormula {
  /** The calculator's row for this package. */
  itemId: number
  family: FormulaFamily
  name: string
  /** Amount without the currency. */
  price: string
  features: string[]
  isPopular: boolean
}

/** `designFormulas` and `items` come in `locale`; prices are read in the grid, as in the calculator. */
export function heroFormulas(designFormulas: readonly PricingFormula[], items: readonly GridItem[], locale: Locale): HeroFormula[] {
  const { pricing, coverage } = messagesFor(locale)
  const design = designFormulas.map((formula): HeroFormula => ({
    itemId: designPlanRowId(formula),
    family: 'design',
    name: formula.name,
    price: formula.price,
    features: formula.features.filter(Boolean),
    isPopular: Boolean(formula.is_hot),
  }))

  // Rows still loading are simply not shown yet.
  const fromGrid = (item: GridItem | undefined, formula: Pick<HeroFormula, 'family' | 'name' | 'features'>): HeroFormula[] => {
    const price = parsePrice(item?.price ?? '')
    if (!item || price.kind !== 'range') return []
    return [{ ...formula, itemId: item.id, price: formatAmount(price.range.min, locale), isPopular: false }]
  }
  const motion = fromGrid(
    items.find(({ id }) => id === MOTION_ROW_ID),
    { family: 'motion', name: pricing.items.motion.name, features: pricing.motionFeatures },
  )
  const coverages = COVERAGE_PLANS.flatMap((plan) =>
    fromGrid(
      items.find((item) => item.coveragePlan === plan.id),
      { family: 'coverage', name: coverage.plans[plan.id], features: coverageFeatures(plan, locale) },
    ),
  )
  return [...design, ...motion, ...coverages]
}

function coverageFeatures({ includes }: CoveragePlan, locale: Locale): string[] {
  const { amounts, wholeEventVideo, usbKeyOnRequest } = messagesFor(locale).coverage
  const equipment: CoverageOptionId[] = ['cameras', 'photoCameras', 'drones']
  return [
    equipment.filter((id) => includes[id] > 0).map((id) => amounts[id](includes[id])).join(', '),
    wholeEventVideo(includes.videoMinutes),
    amounts.photos(includes.photos),
    usbKeyOnRequest,
  ].map((text) => text.charAt(0).toUpperCase() + text.slice(1))
}
