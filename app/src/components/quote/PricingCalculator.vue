<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, useId } from 'vue'
import { useRouter } from 'vue-router'
import { usePricingGrid } from '@/composables/usePricingGrid'
import { track } from '@/lib/analytics'
import type { CoverageJob } from '@/lib/coverage'
import type { GridItem } from '@/lib/pricingGrid'
import {
  DEADLINES,
  DEFAULT_GROUP_ICON,
  STANDARD_DEADLINE,
  deadlineLabel,
  estimateQuote,
  formatAdjustmentRate,
  formatRange,
  groupPricingItems,
  type Deadline,
} from '@/lib/quote'
import {
  STARTERS,
  addLine,
  clampQuantity,
  starterLines,
  type CalculatorLine,
  type Starter,
  type StarterId,
} from '@/lib/pricingCalculator'
import type { PrintJob } from '@/lib/printArea'
import { saveQuoteDraft } from '@/lib/quoteDraft'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NPill from '@/components/base/NPill.vue'
import CoveragePicker from './CoveragePicker.vue'
import PricingRow from './PricingRow.vue'
import QuoteEstimatePanel from './QuoteEstimatePanel.vue'
import QuoteStep from './QuoteStep.vue'
import { useI18n } from '@/i18n'

// The price list as a calculator: every prestation is added where it is read, with
// its quantity or its size, and the estimate follows. The list then becomes a quote
// request on the contact page, already filled in.

const EXTRA_MAX_LENGTH = 80
const QUOTE_SECTION_HASH = '#devis'

const { t, localePath } = useI18n()
const c = computed(() => t.value.calculator)
const router = useRouter()
const tabsId = useId()

const { items, frenchItems, loaded, load } = usePricingGrid()
onMounted(load)

const groups = computed(() => groupPricingItems(items.value))
const itemsById = computed(() => new Map<number, GridItem>(items.value.map((item) => [item.id, item])))

const activeIndex = ref(0)
const starterId = ref<StarterId | null>(null)
const deadline = shallowRef<Deadline>(STANDARD_DEADLINE)
const lines = ref<CalculatorLine[]>([])
const extras = ref<string[]>([])
const newExtra = ref('')

const rows = computed(() =>
  lines.value.flatMap((line) => {
    const item = itemsById.value.get(line.id)
    return item ? [{ line, item }] : []
  }),
)
const estimate = computed(() =>
  estimateQuote(
    [
      ...rows.value.map(({ line, item }) => ({ ...item, quantity: line.quantity, print: line.print, coverage: line.coverage })),
      // No price in the grid: listed and priced in the quote.
      ...extras.value.map((name) => ({ name, price: '' })),
    ],
    deadline.value,
  ),
)
const prices = computed(() => new Map(rows.value.map(({ line }, index) => [line.id, estimate.value.lines[index].price])))
const hasList = computed(() => rows.value.length > 0 || extras.value.length > 0)
const panelIcon = computed(() => groups.value[activeIndex.value]?.icon ?? DEFAULT_GROUP_ICON)

const lineOf = (id: number) => lines.value.find((line) => line.id === id)
const pickedIn = (group: { items: GridItem[] }) => group.items.filter(({ id }) => lineOf(id)).length
const coverageIn = (group: { items: GridItem[] }) => group.items.filter(({ coveragePlan }) => coveragePlan)
const rowsIn = (group: { items: GridItem[] }) => group.items.filter(({ coveragePlan }) => !coveragePlan)

function add(item: GridItem) {
  lines.value = addLine(lines.value, item, itemsById.value)
}

function remove(id: number) {
  lines.value = lines.value.filter((line) => line.id !== id)
}

function update(id: number, change: Partial<CalculatorLine>) {
  lines.value = lines.value.map((line) => (line.id === id ? { ...line, ...change } : line))
}

function setQuantity(item: GridItem, quantity: number) {
  update(item.id, { quantity: clampQuantity(quantity, item) })
}

function setPrint(item: GridItem, print: PrintJob) {
  update(item.id, { print })
}

function setCoverage(item: GridItem, coverage: CoverageJob) {
  update(item.id, { coverage })
}

function openCategoryOf(itemId: number | undefined) {
  const index = groups.value.findIndex((group) => group.items.some(({ id }) => id === itemId))
  if (index >= 0) activeIndex.value = index
}

function startWith(starter: Starter) {
  starterId.value = starter.id
  lines.value = starterLines(starter, frenchItems.value)
  openCategoryOf(lines.value[0]?.id)
}

/** Adds a prestation from elsewhere on the page and brings the visitor to it. */
async function pick(itemId: number) {
  const item = itemsById.value.get(itemId)
  if (!item) return
  add(item)
  openCategoryOf(itemId)
  await nextTick()
  tabList.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
defineExpose({ pick })

function clear() {
  starterId.value = null
  lines.value = []
  extras.value = []
}

function addExtra() {
  const extra = newExtra.value.trim()
  if (!extra) return
  if (!extras.value.some((existing) => existing.toLowerCase() === extra.toLowerCase())) extras.value = [...extras.value, extra]
  newExtra.value = ''
}

function removeExtra(extra: string) {
  extras.value = extras.value.filter((existing) => existing !== extra)
}

// Tabs pattern: the arrows move from one category to the next.
const tabList = ref<HTMLElement>()
const tabs = ref<HTMLButtonElement[]>([])
function moveTab(offset: number) {
  activeIndex.value = (activeIndex.value + offset + groups.value.length) % groups.value.length
  tabs.value[activeIndex.value]?.focus()
}

const panel = ref<HTMLElement>()
function showEstimate() {
  panel.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function turnIntoQuote() {
  saveQuoteDraft({
    items: rows.value.map(({ line }) => ({ ...line })),
    extras: extras.value,
    deadline: deadline.value.id,
  })
  track('pricing_calculator_to_quote', {
    starter: starterId.value ?? 'none',
    line_count: rows.value.length,
    extra_count: extras.value.length,
    deadline_adjustment_rate: deadline.value.priceAdjustmentRate,
  })
  router.push({ path: localePath('/contact'), hash: QUOTE_SECTION_HASH })
}
</script>

<template>
  <div
    class="grid grid-cols-1 desk:grid-cols-[minmax(0,64fr)_minmax(0,36fr)] rounded-[24px] overflow-clip border border-line bg-nova-surface shadow-nova-md"
  >
    <div class="relative p-4 tab:p-8 flex flex-col gap-9 min-w-0">
      <QuoteStep :number="1" :title="c.stepPick">
        <p v-if="!groups.length && !loaded" class="text-fg-3 text-center text-[13px] py-10 m-0">{{ t.pricing.loading }}</p>
        <template v-else>
          <div
            ref="tabList"
            class="grid grid-cols-2 tab:grid-cols-3 gap-2 scroll-mt-[calc(var(--nav-h)+20px)]"
            role="tablist"
            :aria-label="c.categories"
          >
            <button
              v-for="(group, index) in groups"
              :id="`${tabsId}-tab-${index}`"
              :key="group.title"
              ref="tabs"
              type="button"
              role="tab"
              :aria-selected="index === activeIndex"
              :aria-controls="`${tabsId}-panel-${index}`"
              :tabindex="index === activeIndex ? 0 : -1"
              class="relative flex items-center gap-2.5 min-h-[54px] rounded-md border px-3 py-2 text-left text-[13.5px] leading-tight font-semibold cursor-pointer transition-colors duration-nova"
              :class="
                index === activeIndex
                  ? 'bg-nova-navy border-nova-navy text-white'
                  : 'bg-nova-surface border-line-strong text-fg-1 hover:border-nova-teal'
              "
              @click="activeIndex = index"
              @keydown.right.prevent="moveTab(1)"
              @keydown.left.prevent="moveTab(-1)"
            >
              <NIcon :name="group.icon" :size="18" class="shrink-0" :class="index === activeIndex ? 'text-nova-lime' : 'text-nova-teal dark:text-nova-teal-300'" />
              <span class="min-w-0 flex-1">{{ group.title }}</span>
              <span
                v-if="pickedIn(group)"
                class="shrink-0 min-w-5 h-5 px-1 rounded-full grid place-items-center text-[11px] font-bold bg-nova-lime text-[#042b16] tabular-nums"
              >{{ pickedIn(group) }}</span>
            </button>
          </div>

          <!-- Every category stays in the page, hidden or not: search engines read all the prices. -->
          <div
            v-for="(group, index) in groups"
            v-show="index === activeIndex"
            :id="`${tabsId}-panel-${index}`"
            :key="group.title"
            role="tabpanel"
            :aria-labelledby="`${tabsId}-tab-${index}`"
          >
            <CoveragePicker
              v-if="coverageIn(group).length"
              :items="coverageIn(group)"
              :line="coverageIn(group).map(({ id }) => lineOf(id)).find(Boolean)"
              :price="coverageIn(group).map(({ id }) => prices.get(id)).find(Boolean)"
              @add="add"
              @remove="remove"
              @coverage="setCoverage"
            />
            <ul v-if="rowsIn(group).length" class="list-none m-0 p-0 flex flex-col gap-2.5" :class="{ 'mt-2.5': coverageIn(group).length }">
              <PricingRow
                v-for="item in rowsIn(group)"
                :key="item.id"
                :item="item"
                :line="lineOf(item.id)"
                :price="prices.get(item.id)"
                @add="add(item)"
                @remove="remove(item.id)"
                @quantity="setQuantity(item, $event)"
                @print="setPrint(item, $event)"
              />
            </ul>
          </div>
        </template>
      </QuoteStep>

      <QuoteStep :number="2" :title="t.quote.stepDeadline">
        <div class="flex gap-2 flex-wrap">
          <NPill
            v-for="option in DEADLINES"
            :key="option.id"
            type="button"
            :active="option === deadline"
            :aria-pressed="option === deadline"
            @click="deadline = option"
          >
            {{ deadlineLabel(option) }}
            <template v-if="option.priceAdjustmentRate"> · {{ formatAdjustmentRate(option.priceAdjustmentRate) }}</template>
          </NPill>
        </div>
      </QuoteStep>

      <QuoteStep :number="3" :title="c.addOther" :hint="t.common.optional">
        <form class="flex gap-2" @submit.prevent="addExtra">
          <input
            v-model="newExtra"
            type="text"
            :maxlength="EXTRA_MAX_LENGTH"
            :aria-label="c.addOther"
            :placeholder="c.addOtherPlaceholder"
            class="calculator__field flex-1 min-w-0"
          />
          <button
            type="submit"
            class="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-nova-navy bg-nova-navy text-white font-semibold text-[13px] px-4 cursor-pointer transition-opacity duration-nova disabled:opacity-40 disabled:cursor-not-allowed"
            :disabled="!newExtra.trim()"
          ><NIcon name="plus" :size="15" /> {{ c.add }}</button>
        </form>
        <ul v-if="extras.length" class="list-none m-0 p-0 flex flex-wrap gap-2" :aria-label="c.extraHint">
          <li
            v-for="extra in extras"
            :key="extra"
            class="inline-flex items-center gap-1 max-w-full rounded-full border border-nova-teal bg-nova-fog pl-3.5 pr-1 py-1 text-[13px] font-semibold text-fg-1"
          >
            <span class="truncate">{{ extra }}</span>
            <button
              type="button"
              class="grid place-items-center w-7 h-7 shrink-0 rounded-full border-0 bg-transparent text-fg-3 cursor-pointer hover:text-err"
              :aria-label="c.remove(extra)"
              @click="removeExtra(extra)"
            ><NIcon name="x" :size="14" /></button>
          </li>
        </ul>
        <p v-if="extras.length" class="m-0 text-[12.5px] text-fg-3">{{ c.extraHint }}</p>
      </QuoteStep>

      <!-- One column: the estimate is below the list, so the total follows the scroll. -->
      <div
        v-if="hasList"
        class="desk:hidden sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-full bg-nova-navy-900 text-white pl-5 pr-1.5 py-1.5 shadow-nova-lg"
      >
        <span class="font-bold text-[15px] tabular-nums truncate">{{ estimate.total ? formatRange(estimate.total) : t.quote.onQuote }}</span>
        <button
          type="button"
          class="shrink-0 h-10 rounded-full border-0 bg-nova-lime text-[#042b16] font-semibold text-[13px] px-4 cursor-pointer"
          @click="showEstimate"
        >{{ c.seeEstimate }}</button>
      </div>
    </div>

    <div ref="panel" class="grid scroll-mt-[var(--nav-h)]">
      <QuoteEstimatePanel :estimate="estimate" :deadline="deadline" :icon="panelIcon">
        <div v-if="hasList" class="flex flex-col gap-2.5 pt-2">
          <NButton variant="accent" size="lg" icon="arrow-right" block class="!rounded-full !whitespace-normal" @click="turnIntoQuote">
            {{ c.toQuote }}
          </NButton>
          <p class="m-0 text-[12.5px] text-fg-on-dark-3">{{ c.toQuoteHint }}</p>
          <button
            type="button"
            class="self-start p-0 py-1 border-0 bg-transparent text-[13px] font-semibold text-fg-on-dark-2 underline underline-offset-4 cursor-pointer hover:text-white"
            @click="clear"
          >{{ c.clear }}</button>
        </div>
        <div v-else class="flex flex-col gap-3 pt-2">
          <p class="m-0 text-[13.5px] text-fg-on-dark-2">{{ c.startFrom }}</p>
          <button
            v-for="starter in STARTERS"
            :key="starter.id"
            type="button"
            class="flex items-center gap-3 min-h-12 rounded-md border border-white/15 bg-white/5 px-4 text-left text-white text-[14px] font-semibold cursor-pointer transition-colors duration-nova hover:border-nova-lime"
            @click="startWith(starter)"
          >
            <NIcon :name="starter.icon" :size="17" class="text-nova-lime shrink-0" />
            {{ c.starters[starter.id] }}
          </button>
        </div>
      </QuoteEstimatePanel>
    </div>
  </div>
</template>

<style scoped>
.calculator__field {
  height: 44px;
  box-sizing: border-box;
  border: 1px solid var(--color-line-strong);
  border-radius: 8px;
  background: var(--color-nova-paper);
  color: var(--color-fg-1);
  font: 400 14px/1.2 var(--font-sans);
  padding: 0 14px;
  outline: none;
  transition: border-color 150ms, box-shadow 150ms;
}
.calculator__field:focus {
  border-color: var(--color-nova-lime);
  box-shadow: 0 0 0 3px rgba(12, 242, 93, 0.18);
  background: var(--color-nova-surface);
}
</style>
