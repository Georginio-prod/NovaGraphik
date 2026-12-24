import type { PricingFormula, PricingItem } from './api'
import { COVERAGE_PLANS, coverageDetails, coveragePlan, type CoveragePlanId } from './coverage'
import { formatAmount, priceBatch } from './quote'
import { messagesFor, type Messages } from '@/i18n'
import { localizeRow } from '@/i18n/content'
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales'

// The public price list: the rows written in /espace-nova/tarifs, completed with
// what the calculator needs and the dashboard has no field for — prints priced per
// square metre, cutting, motion design by the 45 seconds, event coverage to adjust,
// how copies go up past the first batch, and the design packages.
// Rows are matched by their French name: one added to the dashboard under the name
// of a row below takes its place, price included.

export interface GridItem extends PricingItem {
  /** Copies go up by this many past the grid's batch; by whole batches when left out. */
  quantityStep?: number
  /** Cutting to shape, in FCFA per square metre, for the prints that offer it. */
  cuttingRate?: number
  /** The coverage package this row is, adjusted by the client. */
  coveragePlan?: CoveragePlanId
  /** A package: the list holds one of its family at a time. */
  packageOf?: 'design' | 'coverage'
}

type GridRule = Pick<GridItem, 'quantityStep' | 'cuttingRate' | 'coveragePlan' | 'packageOf'> & {
  /** Batch the price is for, when the dashboard price does not say it. */
  batchSize?: number
  /** Listed in this group rather than in the dashboard's. */
  group?: GroupId
}

type GroupId = keyof Messages['pricing']['groups']
type RowText = keyof Messages['pricing']['items']

interface CodeRow {
  /** Negative ids: they never meet those of the dashboard rows. */
  id: number
  text: RowText
  group: GroupId
  price: number
  /** What the price is for, when it is not one prestation. */
  unit?: string
  rule?: GridRule
}

const GROUPS: Record<GroupId, { icon: string; hasWeekDiscount: boolean; afterIcon: string }> = {
  largePrints: { icon: 'maximize', hasWeekDiscount: true, afterIcon: 'printer' },
  motion: { icon: 'clapperboard', hasWeekDiscount: true, afterIcon: 'share-2' },
  // The date of an event is not a flexible deadline: no discount for waiting a week.
  coverage: { icon: 'camera', hasWeekDiscount: false, afterIcon: 'share-2' },
}

const SQUARE_METER = 'm²'
const MOTION_SECONDS = 45

export const MOTION_ROW_ID = -3
const COVERAGE_ROWS: Record<CoveragePlanId, { id: number; text: RowText }> = {
  basic: { id: -11, text: 'coverageBasic' },
  standard: { id: -12, text: 'coverageStandard' },
  premium: { id: -13, text: 'coveragePremium' },
}

const CODE_ROWS: CodeRow[] = [
  { id: -1, text: 'tarpaulin', group: 'largePrints', price: 2000, unit: SQUARE_METER },
  { id: -2, text: 'sticker', group: 'largePrints', price: 1500, unit: SQUARE_METER, rule: { cuttingRate: 700 } },
  {
    id: MOTION_ROW_ID,
    text: 'motion',
    group: 'motion',
    price: 35_000,
    unit: `${MOTION_SECONDS} s`,
    rule: { quantityStep: MOTION_SECONDS },
  },
  ...COVERAGE_PLANS.map(({ id, price }): CodeRow => ({
    ...COVERAGE_ROWS[id],
    group: 'coverage',
    price,
    rule: { coveragePlan: id, packageOf: 'coverage' },
  })),
]

const DASHBOARD_RULES: Record<string, GridRule> = {
  // 15 000 FCFA for 100 cards, then half of it for each 50 more.
  [nameKey('Carte de visite + impression')]: { batchSize: 100, quantityStep: 50 },
  [nameKey('Mini animation / teaser (motion)')]: { group: 'motion' },
}

/** The design packages are listed first in the group with this icon (« Identité visuelle »). */
const DESIGN_GROUP_ICON = 'palette'
const DESIGN_PLAN_ID_OFFSET = 100

export const coverageRowId = (plan: CoveragePlanId) => COVERAGE_ROWS[plan].id
export const designPlanRowId = (formula: Pick<PricingFormula, 'id'>) => -(DESIGN_PLAN_ID_OFFSET + formula.id)

/** The whole price list in `locale`; empty until the dashboard rows are loaded. */
export function completePricingGrid(
  rows: readonly PricingItem[],
  locale: Locale,
  formulas: readonly PricingFormula[] = [],
): GridItem[] {
  if (!rows.length) return []
  const items: { item: GridItem; icon: string }[] = rows.map((row) => ({
    item: withRule(localizeRow(row, locale), ruleOf(row.name), locale),
    icon: row.group_icon,
  }))

  const known = new Set(rows.map(({ name }) => nameKey(name)))
  const missing = CODE_ROWS.filter(({ text }) => !known.has(nameKey(frenchName(text))))
  for (const { icon, afterIcon } of Object.values(GROUPS)) {
    const added = missing
      .filter(({ group }) => GROUPS[group].icon === icon)
      .map((row) => ({ item: withRule(codeItem(row, locale), row.rule, locale), icon: afterIcon }))
    const last = items.map((entry) => entry.icon).lastIndexOf(afterIcon)
    items.splice(last < 0 ? items.length : last + 1, 0, ...added)
  }

  const designIndex = Math.max(0, items.findIndex(({ icon }) => icon === DESIGN_GROUP_ICON))
  const design = items[designIndex].item
  const plans = formulas.map((formula) => designPlanItem(localizeRow(formula, locale), design, locale))
  return [...items.slice(0, designIndex).map(({ item }) => item), ...plans, ...items.slice(designIndex).map(({ item }) => item)]
}

function frenchName(text: RowText): string {
  return messagesFor(DEFAULT_LOCALE).pricing.items[text].name
}

function ruleOf(name: string): GridRule | undefined {
  const key = nameKey(name)
  return DASHBOARD_RULES[key] ?? CODE_ROWS.find(({ text }) => nameKey(frenchName(text)) === key)?.rule
}

function withRule(item: PricingItem, rule: GridRule | undefined, locale: Locale): GridItem {
  if (!rule) return item
  const { batchSize, group, ...rest } = rule
  const needsBatch = batchSize && !priceBatch(item.price)
  const price = needsBatch ? `${item.price} / ${batchSize} ${messagesFor(locale).pricing.copies}` : item.price
  return { ...item, ...(group && groupFields(group, locale)), ...rest, price }
}

function codeItem({ id, text, group, price, unit, rule }: CodeRow, locale: Locale): PricingItem {
  const amount = formatAmount(price, locale)
  const { name, description } = messagesFor(locale).pricing.items[text]
  const plan = rule?.coveragePlan && coveragePlan(rule.coveragePlan)
  return {
    id,
    ...groupFields(group, locale),
    name,
    description: plan ? coverageDetails(plan, plan.includes, locale) : description,
    price: unit ? `${amount} / ${unit}` : amount,
    position: 0,
    visible: 1,
  }
}

function groupFields(group: GroupId, locale: Locale) {
  const { icon, hasWeekDiscount } = GROUPS[group]
  return { group_title: messagesFor(locale).pricing.groups[group], group_icon: icon, group_week_discount: hasWeekDiscount }
}

function designPlanItem(formula: PricingFormula, { group_title, group_icon, group_week_discount }: GridItem, locale: Locale): GridItem {
  return {
    id: designPlanRowId(formula),
    group_title,
    group_icon,
    group_week_discount,
    name: messagesFor(locale).pricing.designPlan(formula.name),
    description: formula.features.filter(Boolean).join(', '),
    price: formula.price,
    position: formula.position,
    visible: 1,
    packageOf: 'design',
  }
}

/** Picking a package takes the place of the other one of its family. */
export function takesPlaceOf(item: GridItem, other: GridItem): boolean {
  return Boolean(item.packageOf) && item.packageOf === other.packageOf && item.id !== other.id
}

/** Accents, case and punctuation aside, so a small edit of a name in the grid still matches. */
export function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/gi, '')
    .toLowerCase()
}
