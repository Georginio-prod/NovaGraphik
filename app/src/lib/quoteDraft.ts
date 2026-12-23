import { COVERAGE_OPTIONS, type CoverageJob } from './coverage'
import { DEFAULT_PRINT_JOB, MAX_SIDE_CM, type PrintJob } from './printArea'
import { DEADLINES, type DeadlineId } from './quote'

// The pricing page's calculator hands its list over to the quote request form on
// the contact page: the form opens with the same prestations, quantities,
// print sizes, event coverage and deadline, and the needs outside the grid in its notes. The draft lives in the
// tab's session and is read once.

export interface QuoteDraftItem {
  id: number
  quantity: number
  /** Size of one copy, for the prints priced per square metre. */
  print?: PrintJob
  /** The event coverage as adjusted. */
  coverage?: CoverageJob
}

export interface QuoteDraft {
  items: QuoteDraftItem[]
  /** Needs outside the pricing grid, priced in the quote. */
  extras: string[]
  deadline: DeadlineId
}

const STORAGE_KEY = 'nova:quote-draft'

export function saveQuoteDraft(draft: QuoteDraft): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Storage refused (private mode): the form simply opens empty.
  }
}

/** The draft left by the calculator, if any; it is removed as it is read. */
export function takeQuoteDraft(): QuoteDraft | null {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    return stored ? readDraft(JSON.parse(stored)) : null
  } catch {
    return null
  }
}

function readDraft(value: unknown): QuoteDraft | null {
  if (!value || typeof value !== 'object') return null
  const { items, extras, deadline } = value as Record<string, unknown>
  if (!Array.isArray(items) || !Array.isArray(extras)) return null
  return {
    items: items.filter(isDraftItem).map(readItem),
    extras: extras.filter((extra): extra is string => typeof extra === 'string' && extra.trim() !== ''),
    deadline: DEADLINES.find(({ id }) => id === deadline)?.id ?? 'standard',
  }
}

function isDraftItem(item: unknown): item is QuoteDraftItem {
  const { id, quantity } = (item ?? {}) as Record<string, unknown>
  return Number.isInteger(id) && Number.isInteger(quantity) && (quantity as number) > 0
}

function readItem({ id, quantity, print, coverage }: QuoteDraftItem): QuoteDraftItem {
  return {
    id,
    quantity,
    ...(print && { print: readPrint(print) }),
    ...(coverage && isCoverage(coverage) && { coverage }),
  }
}

function isCoverage(coverage: CoverageJob): boolean {
  return COVERAGE_OPTIONS.every(({ id, max }) => Number.isInteger(coverage[id]) && coverage[id] >= 0 && coverage[id] <= max)
}

function readPrint(print: PrintJob): PrintJob {
  const isSide = (side: unknown): side is number => Number.isInteger(side) && (side as number) > 0 && (side as number) <= MAX_SIDE_CM
  if (!isSide(print.widthCm) || !isSide(print.heightCm)) return DEFAULT_PRINT_JOB
  return { widthCm: print.widthCm, heightCm: print.heightCm, isCut: print.isCut === true }
}
