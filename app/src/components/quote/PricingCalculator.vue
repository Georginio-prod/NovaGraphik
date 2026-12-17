<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { usePricingItems } from '@/composables/useEditable'
import { track } from '@/lib/analytics'
import type { PricingItem } from '@/lib/api'
import {
  DEADLINES,
  STANDARD_DEADLINE,
  deadlineLabel,
  estimateQuote,
  formatAdjustmentRate,
  formatPrice,
  groupPricingItems,
  parsePrice,
  priceBatch,
  type Deadline,
} from '@/lib/quote'
import {
  MAX_QUANTITY,
  STARTERS,
  clampQuantity,
  quantityStep,
  starterLines,
  type CalculatorLine,
  type Starter,
} from '@/lib/pricingCalculator'
import { saveQuoteDraft } from '@/lib/quoteDraft'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NPill from '@/components/base/NPill.vue'
import QuoteEstimatePanel from './QuoteEstimatePanel.vue'
import QuoteStep from './QuoteStep.vue'
import { useI18n } from '@/i18n'

// "Combien coûte votre projet ?": a typical project fills the list from the
// pricing grid, then everything is adjustable — quantities, lines removed or
// added, needs outside the grid. The estimate follows each change, and the list
// becomes a quote request on the contact page, already filled in.

const EXTRA_MAX_LENGTH = 80
const QUOTE_SECTION_HASH = '#devis'

const { t, localePath } = useI18n()
const c = computed(() => t.value.calculator)
const router = useRouter()

const { items, frenchItems, load } = usePricingItems()
onMounted(load)

const itemsById = computed(() => new Map(items.value.map((item) => [item.id, item])))
const groups = computed(() => groupPricingItems(items.value))

const starter = shallowRef<Starter>(STARTERS[0])
const deadline = shallowRef<Deadline>(STANDARD_DEADLINE)
const lines = ref<CalculatorLine[]>([])
const extras = ref<string[]>([])
const newExtra = ref('')
// Once the visitor has touched the list, a late refresh of the grid leaves it alone.
const edited = ref(false)

function startWith(next: Starter) {
  starter.value = next
  lines.value = starterLines(next, frenchItems.value)
  edited.value = false
}

watch(
  frenchItems,
  () => {
    if (!edited.value) lines.value = starterLines(starter.value, frenchItems.value)
  },
  { immediate: true },
)

interface Row {
  line: CalculatorLine
  item: PricingItem
}

const rows = computed<Row[]>(() =>
  lines.value.flatMap((line) => {
    const item = itemsById.value.get(line.id)
    return item ? [{ line, item }] : []
  }),
)

const estimate = computed(() =>
  estimateQuote(
    [
      ...rows.value.map(({ line, item }) => ({ ...item, quantity: line.quantity })),
      // No price in the grid: listed and priced in the quote.
      ...extras.value.map((name) => ({ name, price: '' })),
    ],
    deadline.value,
  ),
)
const rowPrices = computed(() => estimate.value.lines.slice(0, rows.value.length).map(({ price }) => price))
const hasList = computed(() => rows.value.length > 0 || extras.value.length > 0)

const addableGroups = computed(() =>
  groups.value
    .map((group) => ({ ...group, items: group.items.filter(({ id }) => !lines.value.some((line) => line.id === id)) }))
    .filter((group) => group.items.length),
)

function unitPrice(item: PricingItem): string {
  const price = parsePrice(item.price)
  if (price.kind === 'onQuote') return formatPrice(price)
  const batch = priceBatch(item.price)
  return batch ? c.value.perBatch(formatPrice(price), `${batch.size} ${batch.unit}`) : c.value.each(formatPrice(price))
}

function setQuantity(row: Row, quantity: number) {
  row.line.quantity = clampQuantity(quantity, row.item.price)
  edited.value = true
}

function step(row: Row, direction: 1 | -1) {
  setQuantity(row, row.line.quantity + direction * quantityStep(row.item.price))
}

function onQuantityInput(row: Row, event: Event) {
  const input = event.target as HTMLInputElement
  setQuantity(row, input.valueAsNumber)
  // The field shows the kept value, even when the typed one was out of bounds.
  input.value = String(row.line.quantity)
}

function removeLine(id: number) {
  lines.value = lines.value.filter((line) => line.id !== id)
  edited.value = true
}

function addLine(event: Event) {
  const select = event.target as HTMLSelectElement
  const item = itemsById.value.get(Number(select.value))
  select.value = ''
  if (!item) return
  lines.value = [...lines.value, { id: item.id, quantity: quantityStep(item.price) }]
  edited.value = true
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

function turnIntoQuote() {
  saveQuoteDraft({
    items: rows.value.map(({ line }) => ({ id: line.id, quantity: line.quantity })),
    extras: extras.value,
    deadline: deadline.value.id,
  })
  track('pricing_calculator_to_quote', {
    starter: starter.value.id,
    line_count: rows.value.length,
    extra_count: extras.value.length,
    deadline_adjustment_rate: deadline.value.priceAdjustmentRate,
  })
  router.push({ path: localePath('/contact'), hash: QUOTE_SECTION_HASH })
}
</script>

<template>
  <div
    class="grid grid-cols-1 desk:grid-cols-[minmax(0,60fr)_minmax(0,40fr)] rounded-[24px] overflow-clip border border-line bg-nova-surface shadow-nova-md"
  >
    <div class="p-5 tab:p-8 flex flex-col gap-8 min-w-0">
      <QuoteStep :number="1" :title="c.stepStart">
        <div class="flex gap-2 flex-wrap">
          <NPill
            v-for="option in STARTERS"
            :key="option.id"
            type="button"
            :active="option === starter"
            :aria-pressed="option === starter"
            @click="startWith(option)"
          >{{ c.starters[option.id].label }}</NPill>
        </div>
        <p class="m-0 text-[13.5px] text-fg-2 flex items-start gap-2">
          <NIcon :name="starter.icon" :size="16" class="text-nova-teal shrink-0 mt-0.5" />
          {{ c.starters[starter.id].hint }}
        </p>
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

      <QuoteStep :number="3" :title="c.stepList" :hint="c.stepListHint">
        <div class="hidden tab:grid grid-cols-[minmax(0,1fr)_auto_8.5rem_2.25rem] gap-4 text-[11px] font-semibold tracking-wider uppercase text-fg-3 border-b border-line pb-2">
          <span>{{ c.service }}</span>
          <span class="w-[156px] text-center">{{ c.quantity }}</span>
          <span class="text-right">{{ c.price }}</span>
          <span />
        </div>

        <TransitionGroup
          tag="ul"
          class="relative list-none m-0 p-0"
          move-class="transition-transform duration-300 ease-nova"
          enter-active-class="transition duration-300 ease-nova-out"
          leave-active-class="absolute inset-x-0 transition duration-200 ease-nova"
          enter-from-class="opacity-0 -translate-y-1"
          leave-to-class="opacity-0"
        >
          <li
            v-for="(row, index) in rows"
            :key="row.line.id"
            class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 py-4 border-b border-line bg-nova-surface tab:grid-cols-[minmax(0,1fr)_auto_8.5rem_2.25rem] tab:gap-x-4 tab:items-center"
          >
            <div class="min-w-0">
              <div class="font-semibold text-[14.5px] text-fg-1 leading-snug">{{ row.item.name }}</div>
              <div v-if="row.item.description" class="text-[12.5px] text-fg-3 leading-snug mt-0.5">{{ row.item.description }}</div>
              <div class="text-[12px] font-medium text-nova-teal mt-1">{{ unitPrice(row.item) }}</div>
            </div>

            <button
              type="button"
              class="row-start-1 col-start-2 justify-self-end tab:row-start-auto tab:col-start-auto tab:order-last w-9 h-9 rounded-full grid place-items-center text-fg-3 bg-transparent border-0 cursor-pointer transition-colors duration-nova hover:bg-nova-fog hover:text-err"
              :aria-label="c.remove(row.item.name)"
              @click="removeLine(row.line.id)"
            >
              <NIcon name="x" :size="16" />
            </button>

            <div class="flex items-center gap-1.5 tab:w-[156px] tab:justify-center">
              <button
                type="button"
                class="calculator__step"
                :disabled="row.line.quantity <= quantityStep(row.item.price)"
                :aria-label="c.decrease(row.item.name)"
                @click="step(row, -1)"
              >−</button>
              <input
                type="number"
                inputmode="numeric"
                :min="quantityStep(row.item.price)"
                :max="MAX_QUANTITY"
                :step="quantityStep(row.item.price)"
                :value="row.line.quantity"
                :aria-label="c.quantityOf(row.item.name)"
                class="calculator__quantity"
                @change="onQuantityInput(row, $event)"
              />
              <button
                type="button"
                class="calculator__step"
                :disabled="row.line.quantity >= MAX_QUANTITY"
                :aria-label="c.increase(row.item.name)"
                @click="step(row, 1)"
              >+</button>
              <span v-if="priceBatch(row.item.price)" class="text-[12px] text-fg-3">{{ priceBatch(row.item.price)?.unit }}</span>
            </div>

            <div class="text-right font-bold text-[15px] text-fg-1 tabular-nums self-center">
              {{ rowPrices[index] ? formatPrice(rowPrices[index]) : '' }}
            </div>
          </li>

          <li
            v-for="extra in extras"
            :key="`extra-${extra}`"
            class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 py-4 border-b border-line bg-nova-surface tab:grid-cols-[minmax(0,1fr)_auto_8.5rem_2.25rem] tab:gap-x-4 tab:items-center"
          >
            <div class="min-w-0">
              <div class="font-semibold text-[14.5px] text-fg-1 leading-snug break-words">{{ extra }}</div>
              <div class="text-[12.5px] text-fg-3 mt-0.5">{{ c.extraHint }}</div>
            </div>
            <button
              type="button"
              class="row-start-1 col-start-2 justify-self-end tab:row-start-auto tab:col-start-auto tab:order-last w-9 h-9 rounded-full grid place-items-center text-fg-3 bg-transparent border-0 cursor-pointer transition-colors duration-nova hover:bg-nova-fog hover:text-err"
              :aria-label="c.remove(extra)"
              @click="removeExtra(extra)"
            >
              <NIcon name="x" :size="16" />
            </button>
            <span class="hidden tab:block tab:w-[156px]" />
            <div class="col-span-2 tab:col-span-1 text-right font-semibold text-[13.5px] text-fg-3">{{ t.quote.onQuote }}</div>
          </li>
        </TransitionGroup>

        <p v-if="!hasList" class="m-0 py-6 text-center text-[13.5px] text-fg-3 border-b border-line">{{ c.empty }}</p>

        <div class="grid gap-3 tab:grid-cols-2 pt-2">
          <label class="flex flex-col gap-1.5 min-w-0">
            <span class="text-[12px] font-semibold text-fg-2">{{ c.addFromGrid }}</span>
            <select class="calculator__field cursor-pointer" :disabled="!addableGroups.length" @change="addLine">
              <option value="">{{ c.addFromGridPlaceholder }}</option>
              <optgroup v-for="group in addableGroups" :key="group.title" :label="group.title">
                <option v-for="item in group.items" :key="item.id" :value="item.id">
                  {{ item.name }} · {{ formatPrice(parsePrice(item.price)) }}
                </option>
              </optgroup>
            </select>
          </label>
          <form class="flex flex-col gap-1.5 min-w-0" @submit.prevent="addExtra">
            <label for="calculator-extra" class="text-[12px] font-semibold text-fg-2">{{ c.addOther }}</label>
            <div class="flex gap-2">
              <input
                id="calculator-extra"
                v-model="newExtra"
                type="text"
                :maxlength="EXTRA_MAX_LENGTH"
                :placeholder="c.addOtherPlaceholder"
                class="calculator__field flex-1 min-w-0"
              />
              <button
                type="submit"
                class="shrink-0 inline-flex items-center gap-1.5 rounded-sm border border-nova-navy bg-nova-navy text-white font-semibold text-[13px] px-3.5 cursor-pointer transition-opacity duration-nova disabled:opacity-40 disabled:cursor-not-allowed"
                :disabled="!newExtra.trim()"
              >
                <NIcon name="plus" :size="15" /> {{ c.add }}
              </button>
            </div>
          </form>
        </div>
      </QuoteStep>
    </div>

    <QuoteEstimatePanel :estimate="estimate" :deadline="deadline" :icon="starter.icon">
      <div class="flex flex-col gap-2.5 pt-2">
        <NButton
          variant="accent"
          size="lg"
          icon="arrow-right"
          block
          class="!rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!hasList"
          @click="turnIntoQuote"
        >
          {{ c.toQuote }}
        </NButton>
        <p class="m-0 text-[12.5px] text-fg-on-dark-3">{{ c.toQuoteHint }}</p>
      </div>
    </QuoteEstimatePanel>
  </div>
</template>

<style scoped>
.calculator__step {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 9999px;
  border: 1px solid var(--color-line-strong);
  background: var(--color-nova-surface);
  color: var(--color-fg-1);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition: border-color 150ms, background-color 150ms, scale 150ms;
}
.calculator__step:hover:not(:disabled) {
  border-color: var(--color-nova-teal);
  background: var(--color-nova-fog);
}
.calculator__step:active:not(:disabled) {
  scale: 0.94;
}
.calculator__step:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.calculator__quantity {
  width: 72px;
  height: 36px;
  box-sizing: border-box;
  border: 1px solid var(--color-line-strong);
  border-radius: 8px;
  background: var(--color-nova-paper);
  color: var(--color-fg-1);
  font: 600 14px/1 var(--font-sans);
  font-variant-numeric: tabular-nums;
  text-align: center;
  outline: none;
  appearance: textfield;
  -moz-appearance: textfield;
}
.calculator__quantity::-webkit-inner-spin-button,
.calculator__quantity::-webkit-outer-spin-button {
  appearance: none;
  margin: 0;
}

.calculator__field {
  height: 42px;
  box-sizing: border-box;
  border: 1px solid var(--color-line-strong);
  border-radius: 8px;
  background: var(--color-nova-paper);
  color: var(--color-fg-1);
  font: 400 14px/1.2 var(--font-sans);
  padding: 0 12px;
  outline: none;
  transition: border-color 150ms, box-shadow 150ms;
}

.calculator__quantity:focus,
.calculator__field:focus {
  border-color: var(--color-nova-lime);
  box-shadow: 0 0 0 3px rgba(12, 242, 93, 0.18);
  background: var(--color-nova-surface);
}
</style>
