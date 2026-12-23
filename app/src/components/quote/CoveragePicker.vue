<script setup lang="ts">
import { computed } from 'vue'
import {
  COVERAGE_OPTIONS,
  cheaperPlan,
  clampOption,
  coverageFeatures,
  coveragePlan,
  optionPrice,
  type CoverageJob,
  type CoverageFeatureId,
  type CoverageOption,
  type CoveragePlan,
} from '@/lib/coverage'
import type { CalculatorLine } from '@/lib/pricingCalculator'
import type { GridItem } from '@/lib/pricingGrid'
import { formatFcfa, formatGridPrice, formatPrice, parsePrice, type Price } from '@/lib/quote'
import NIcon from '@/components/base/NIcon.vue'
import NSwitch from '@/components/base/NSwitch.vue'
import QuantityStepper from './QuantityStepper.vue'
import RemoveButton from './RemoveButton.vue'
import { useI18n } from '@/i18n'

// Event coverage: the packages side by side, then the chosen one to adjust — more
// cameras, a drone, a longer video. Each addition shows its price, and a package
// that would do the same for less is pointed out.
const props = defineProps<{ items: GridItem[]; line?: CalculatorLine; price?: Price }>()
const emit = defineEmits<{ add: [item: GridItem]; remove: [id: number]; coverage: [item: GridItem, job: CoverageJob] }>()

const FEATURE_ICONS: Record<CoverageFeatureId, string> = {
  cameras: 'video',
  photoCameras: 'camera',
  drones: 'drone',
  videoMinutes: 'film',
  photos: 'image',
  creativeVideos: 'megaphone',
  usbKey: 'usb',
}

const { t } = useI18n()
const c = computed(() => t.value.coverage)

/** The packages at the price of the grid, which the dashboard may have changed. */
const offers = computed(() =>
  props.items.flatMap((item) => {
    const price = parsePrice(item.price)
    if (!item.coveragePlan || price.kind !== 'range') return []
    const plan: CoveragePlan = { ...coveragePlan(item.coveragePlan), price: price.range.min }
    return [{ item, plan }]
  }),
)
const chosen = computed(() => offers.value.find(({ item }) => item.id === props.line?.id))
const job = computed(() => props.line?.coverage ?? chosen.value?.plan.includes)
const cheaper = computed(() => {
  if (!chosen.value || !job.value) return null
  const best = cheaperPlan(offers.value.map(({ plan }) => plan), chosen.value.plan, job.value)
  const offer = offers.value.find(({ plan }) => plan.id === best?.plan.id)
  return best && offer ? { ...offer, total: best.total } : null
})

const included = (plan: CoveragePlan) =>
  coverageFeatures(plan, plan.includes).map(({ id, text, dependsOnEvent }) => ({ id, text: dependsOnEvent ? c.value.byEvent(text) : text }))

function adjust(change: Partial<CoverageJob>) {
  if (chosen.value && job.value) emit('coverage', chosen.value.item, { ...job.value, ...change })
}

function setOption(option: CoverageOption, amount: number) {
  if (chosen.value) adjust({ [option.id]: clampOption(chosen.value.plan, option, amount) })
}

/** The options of the chosen package, each with what it costs here. */
const options = computed(() => {
  if (!chosen.value || !job.value) return []
  const { plan } = chosen.value
  const current = job.value
  return COVERAGE_OPTIONS.map((option) => {
    const stepPrice = c.value.stepPrice(formatFcfa(option.stepPrice), option.step)
    const upTo = plan.upTo?.[option.id]
    return {
      option,
      quantity: current[option.id],
      min: plan.includes[option.id],
      hint: upTo ? c.value.stepPriceAfterRange(plan.includes[option.id], upTo, stepPrice) : stepPrice,
      addedPrice: optionPrice(plan, option, current),
    }
  })
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="m-0 text-[13.5px] text-fg-2">{{ c.pickPlan }}</p>

    <ul class="list-none m-0 p-0 grid gap-2.5 tab:grid-cols-3">
      <li
        v-for="{ item, plan } in offers"
        :key="item.id"
        class="flex flex-col rounded-lg border p-4 transition-[border-color,background-color] duration-nova"
        :class="item.id === line?.id ? 'border-nova-teal bg-nova-fog' : 'border-line bg-nova-surface hover:border-nova-teal-300'"
      >
        <span class="font-display font-semibold text-[24px] leading-tight text-fg-1">{{ c.plans[plan.id] }}</span>
        <span class="text-[14.5px] font-bold text-nova-teal dark:text-nova-teal-300 tabular-nums mt-0.5">{{ formatGridPrice(item.price) }}</span>
        <ul class="list-none m-0 mt-3 mb-4 p-0 grid grid-cols-2 tab:grid-cols-1 gap-x-3 gap-y-1.5 text-[13px] leading-snug text-fg-2">
          <li v-for="{ id, text } in included(plan)" :key="id" class="flex items-start gap-2">
            <NIcon :name="FEATURE_ICONS[id]" :size="15" class="text-nova-teal dark:text-nova-teal-300 mt-px" />
            <span class="block first-letter:uppercase">{{ text }}</span>
          </li>
        </ul>
        <button
          type="button"
          class="mt-auto inline-flex items-center justify-center gap-1.5 h-10 rounded-full border font-semibold text-[13px] px-4 transition-colors duration-nova"
          :class="
            item.id === line?.id
              ? 'border-nova-navy bg-nova-navy text-white cursor-default'
              : 'border-line-strong bg-nova-surface text-fg-1 cursor-pointer hover:bg-nova-navy hover:border-nova-navy hover:text-white'
          "
          :aria-pressed="item.id === line?.id"
          :aria-label="`${item.id === line?.id ? c.chosen : c.choose} : ${item.name}`"
          @click="emit('add', item)"
        >
          <NIcon :name="item.id === line?.id ? 'check' : 'plus'" :size="15" />
          {{ item.id === line?.id ? c.chosen : c.choose }}
        </button>
      </li>
    </ul>

    <div v-if="chosen && job" class="rounded-lg border border-nova-teal bg-nova-fog p-4 tab:p-5">
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <div class="font-semibold text-[15px] text-fg-1 leading-snug">{{ c.adjust }}</div>
          <div class="text-[13px] text-fg-3 mt-0.5">{{ chosen.item.name }}</div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-bold text-[16px] text-fg-1 tabular-nums">{{ price ? formatPrice(price) : '' }}</span>
          <RemoveButton :name="chosen.item.name" @click="emit('remove', chosen.item.id)" />
        </div>
      </div>

      <ul class="list-none m-0 mt-3 p-0">
        <li
          v-for="{ option, quantity, min, hint, addedPrice } in options"
          :key="option.id"
          class="grid grid-cols-[minmax(0,1fr)_auto] tab:grid-cols-[minmax(0,1fr)_auto_116px] items-center gap-x-4 gap-y-2.5 border-t border-line py-3"
        >
          <div class="flex items-start gap-2.5 min-w-0">
            <NIcon :name="FEATURE_ICONS[option.id]" :size="18" class="text-nova-teal dark:text-nova-teal-300 mt-0.5" />
            <div class="min-w-0">
              <div class="text-[14px] font-semibold text-fg-1 leading-snug">{{ c.options[option.id] }}</div>
              <div class="text-[12.5px] text-fg-3 leading-snug mt-0.5">{{ hint }}</div>
            </div>
          </div>
          <QuantityStepper
            class="row-start-2 tab:row-start-auto"
            :quantity="quantity"
            :min="min"
            :max="option.max"
            :step="option.step"
            :name="c.options[option.id]"
            @change="setOption(option, $event)"
          />
          <span
            class="text-right text-[13.5px] tabular-nums whitespace-nowrap"
            :class="addedPrice ? 'font-bold text-fg-1' : 'text-fg-3'"
          >{{ addedPrice ? `+ ${formatFcfa(addedPrice)}` : c.isIncluded }}</span>
        </li>
      </ul>

      <div class="border-t border-line pt-4">
        <div v-if="chosen.plan.includes.hasUsbKey" class="flex items-center gap-2.5 text-[14px] font-semibold text-fg-1">
          <NIcon name="usb" :size="18" class="text-nova-teal dark:text-nova-teal-300" />
          <span class="block first-letter:uppercase">{{ c.usbKeyOffered }}</span>
        </div>
        <NSwitch v-else :model-value="job.hasUsbKey" @update:model-value="adjust({ hasUsbKey: $event })">
          {{ c.usbKeyOption }}
          <span class="block text-[12.5px] font-normal text-fg-3">{{ c.billedExtra }}</span>
        </NSwitch>
      </div>

      <div v-if="cheaper" class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-nova-navy text-white px-4 py-3" role="status">
        <p class="m-0 text-[13.5px] flex-1 min-w-[200px]">{{ c.cheaper(c.plans[cheaper.plan.id], formatFcfa(cheaper.total)) }}</p>
        <button
          type="button"
          class="h-9 rounded-full border-0 bg-nova-lime text-[#042b16] font-semibold text-[13px] px-4 cursor-pointer"
          @click="emit('add', cheaper.item)"
        >{{ c.switchTo(c.plans[cheaper.plan.id]) }}</button>
      </div>
    </div>
  </div>
</template>
