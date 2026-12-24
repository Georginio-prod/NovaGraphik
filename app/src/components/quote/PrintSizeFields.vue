<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import type { GridItem } from '@/lib/pricingGrid'
import {
  MIN_BILLED_SQUARE_METERS,
  billedSquareMeters,
  formatPrintSize,
  formatSide,
  formatSquareMeters,
  parseSide,
  printedSquareMeters,
  type LengthUnit,
  type PrintJob,
} from '@/lib/printArea'
import { formatFcfa, parsePrice } from '@/lib/quote'
import NSwitch from '@/components/base/NSwitch.vue'
import QuantityStepper from './QuantityStepper.vue'
import { useI18n } from '@/i18n'

// Size of a print priced per square metre: width, height, copies, and cutting for
// the stickers. A sheet drawn to scale shows what is being ordered.
const props = defineProps<{ item: GridItem; quantity: number; job: PrintJob }>()
const emit = defineEmits<{ job: [job: PrintJob]; quantity: [quantity: number] }>()

type Side = 'widthCm' | 'heightCm'
const SIDES: Side[] = ['widthCm', 'heightCm']
const UNITS: LengthUnit[] = ['m', 'cm']
const PREVIEW = { width: 116, height: 84, min: 5 }

const { t, locale } = useI18n()
const c = computed(() => t.value.calculator)
const fieldId = useId()

const unit = ref<LengthUnit>('m')
const typed = ref<Record<Side, string>>({ widthCm: '', heightCm: '' })
const label = (side: Side) => (side === 'widthCm' ? c.value.width : c.value.height)

function writeSides() {
  typed.value = {
    widthCm: formatSide(props.job.widthCm, unit.value),
    heightCm: formatSide(props.job.heightCm, unit.value),
  }
}
watch([unit, locale], writeSides, { immediate: true })

// The price follows each keystroke; the field is only rewritten once left.
function onSideInput(side: Side, event: Event) {
  const text = (event.target as HTMLInputElement).value
  typed.value[side] = text
  const centimeters = parseSide(text, unit.value)
  if (centimeters) emit('job', { ...props.job, [side]: centimeters })
}

const billed = computed(() => billedSquareMeters(props.job, props.quantity))
const isUnderMinimum = computed(() => printedSquareMeters(props.job, props.quantity) < MIN_BILLED_SQUARE_METERS)
const squareMeterPrice = computed(() => {
  const price = parsePrice(props.item.price)
  const cutting = props.job.isCut ? (props.item.cuttingRate ?? 0) : 0
  return price.kind === 'range' ? formatFcfa(price.range.min + cutting) : ''
})

const sheetStyle = computed(() => {
  const { widthCm, heightCm } = props.job
  const scale = Math.min(PREVIEW.width / widthCm, PREVIEW.height / heightCm)
  const pixels = (side: number) => `${Math.max(PREVIEW.min, side * scale)}px`
  return { width: pixels(widthCm), height: pixels(heightCm) }
})
</script>

<template>
  <div class="grid gap-5 border-t border-line pt-4 tab:grid-cols-[140px_minmax(0,1fr)]">
    <div class="hidden tab:flex flex-col items-center justify-center gap-2.5 rounded-md bg-nova-surface border border-line py-3" aria-hidden="true">
      <div class="grid place-items-center h-[96px]">
        <div class="print-sheet" :class="job.isCut && 'print-sheet--cut'" :style="sheetStyle" />
      </div>
      <span class="text-[12px] font-semibold text-fg-2 tabular-nums">{{ formatPrintSize(job) }}</span>
    </div>

    <div class="flex flex-col gap-4 min-w-0">
      <div class="flex flex-wrap items-end gap-x-3 gap-y-4">
        <div v-for="side in SIDES" :key="side" class="flex flex-col gap-1.5">
          <label :for="`${fieldId}-${side}`" class="text-[12px] font-semibold text-fg-2">{{ label(side) }}</label>
          <input
            :id="`${fieldId}-${side}`"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            maxlength="7"
            class="print-side"
            :value="typed[side]"
            @input="onSideInput(side, $event)"
            @focus="($event.target as HTMLInputElement).select()"
            @blur="writeSides"
          />
        </div>
        <div class="inline-flex rounded-full border border-line-strong bg-nova-surface p-[3px]" role="group" :aria-label="c.unit">
          <button
            v-for="option in UNITS"
            :key="option"
            type="button"
            class="min-w-10 h-[34px] px-3 rounded-full border-0 text-[13px] font-semibold cursor-pointer transition-colors duration-nova"
            :class="option === unit ? 'bg-nova-navy text-white' : 'bg-transparent text-fg-2 hover:text-fg-1'"
            :aria-pressed="option === unit"
            @click="unit = option"
          >{{ option }}</button>
        </div>
        <div class="flex flex-col gap-1.5">
          <span class="text-[12px] font-semibold text-fg-2">{{ c.copies }}</span>
          <QuantityStepper :quantity="quantity" :min="1" :step="1" :name="item.name" @change="emit('quantity', $event)" />
        </div>
      </div>

      <NSwitch v-if="item.cuttingRate" :model-value="job.isCut" @update:model-value="emit('job', { ...job, isCut: $event })">
        {{ c.cutting }}
        <span class="font-medium text-nova-teal dark:text-nova-teal-300 whitespace-nowrap">{{ c.cuttingPrice(formatFcfa(item.cuttingRate)) }}</span>
      </NSwitch>

      <p class="m-0 text-[13px] text-fg-2 tabular-nums">
        {{ c.surface }} <strong class="text-fg-1">{{ formatSquareMeters(billed) }}</strong> × {{ squareMeterPrice }}
        <span v-if="isUnderMinimum" class="block text-[12px] text-fg-3 mt-0.5">{{ c.minimumSurface(formatSquareMeters(MIN_BILLED_SQUARE_METERS)) }}</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.print-sheet {
  border-radius: 2px;
  background: linear-gradient(135deg, var(--color-nova-navy), var(--color-nova-teal));
  outline: 1.5px dashed transparent;
  outline-offset: 4px;
  transition:
    width 320ms var(--ease-nova-out),
    height 320ms var(--ease-nova-out),
    border-radius 320ms var(--ease-nova-out),
    outline-color 200ms;
}
.print-sheet--cut {
  border-radius: 28%;
  outline-color: var(--color-nova-green);
}

.print-side {
  width: 84px;
  height: 40px;
  box-sizing: border-box;
  border: 1px solid var(--color-line-strong);
  border-radius: 8px;
  background: var(--color-nova-surface);
  color: var(--color-fg-1);
  font: 600 15px/1 var(--font-sans);
  font-variant-numeric: tabular-nums;
  text-align: center;
  outline: none;
  transition: border-color 150ms, box-shadow 150ms;
}
.print-side:focus {
  border-color: var(--color-nova-lime);
  box-shadow: 0 0 0 3px rgba(12, 242, 93, 0.18);
}

@media (prefers-reduced-motion: reduce) {
  .print-sheet {
    transition: none;
  }
}
</style>
