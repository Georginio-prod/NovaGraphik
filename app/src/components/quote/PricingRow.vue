<script setup lang="ts">
import { computed } from 'vue'
import type { GridItem } from '@/lib/pricingGrid'
import { minQuantity, quantityStep, type CalculatorLine } from '@/lib/pricingCalculator'
import type { PrintJob } from '@/lib/printArea'
import { formatFcfa, formatGridPrice, formatPrice, parsePrice, priceBatch, type Price } from '@/lib/quote'
import NIcon from '@/components/base/NIcon.vue'
import PrintSizeFields from './PrintSizeFields.vue'
import QuantityStepper from './QuantityStepper.vue'
import RemoveButton from './RemoveButton.vue'
import { useI18n } from '@/i18n'

// One prestation of the price list: its grid price and "Ajouter"; once in the
// visitor's list, its quantity (or its size) and what it costs.
const props = defineProps<{ item: GridItem; line?: CalculatorLine; price?: Price }>()
const emit = defineEmits<{ add: []; remove: []; quantity: [quantity: number]; print: [job: PrintJob] }>()
const { t } = useI18n()
const c = computed(() => t.value.calculator)

const batch = computed(() => priceBatch(props.item.price))
/** "puis 7 500 FCFA par 50 ex.", when what follows goes up by less than a batch. */
const nextCopies = computed(() => {
  const step = props.item.quantityStep
  const price = parsePrice(props.item.price)
  if (!step || !batch.value || step === batch.value.size || price.kind !== 'range') return ''
  const stepPrice = (price.range.min * step) / batch.value.size
  return c.value.thenPer(formatFcfa(stepPrice), `${step} ${batch.value.unit}`)
})
</script>

<template>
  <li
    class="rounded-lg border p-4 transition-[border-color,background-color] duration-nova"
    :class="line ? 'border-nova-teal bg-nova-fog' : 'border-line bg-nova-surface hover:border-nova-teal-300'"
  >
    <div class="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 items-center" :class="line && !line.print && 'tab:grid-cols-[minmax(0,1fr)_auto_auto_auto]'">
      <div class="min-w-0">
        <div class="font-semibold text-[15px] text-fg-1 leading-snug">{{ item.name }}</div>
        <div class="text-[13px] text-fg-3 leading-snug mt-0.5">{{ item.description }}</div>
        <div class="text-[13.5px] font-bold text-nova-teal dark:text-nova-teal-300 mt-1.5 tabular-nums">
          {{ formatGridPrice(item.price) }}
          <span v-if="nextCopies" class="font-medium text-fg-2">{{ nextCopies }}</span>
        </div>
      </div>

      <button
        v-if="!line"
        type="button"
        class="inline-flex items-center gap-1.5 h-10 rounded-full border border-line-strong bg-nova-surface text-fg-1 font-semibold text-[13px] pl-3 pr-4 cursor-pointer transition-colors duration-nova hover:bg-nova-navy hover:border-nova-navy hover:text-white"
        :aria-label="c.addItem(item.name)"
        @click="emit('add')"
      ><NIcon name="plus" :size="15" /> {{ c.add }}</button>

      <template v-else>
        <QuantityStepper
          v-if="!line.print"
          class="row-start-2 tab:row-start-auto"
          :quantity="line.quantity"
          :min="minQuantity(item)"
          :step="quantityStep(item)"
          :name="item.name"
          :unit="batch?.unit"
          @change="emit('quantity', $event)"
        />
        <div
          class="text-right font-bold text-[16px] text-fg-1 tabular-nums tab:min-w-[116px]"
          :class="line.print ? 'flex items-center gap-2 col-start-2' : 'row-start-2 tab:row-start-auto'"
        >
          <span>{{ price ? formatPrice(price) : '' }}</span>
          <RemoveButton v-if="line.print" :name="item.name" @click="emit('remove')" />
        </div>
        <RemoveButton
          v-if="!line.print"
          class="row-start-1 col-start-2 justify-self-end self-start tab:self-center tab:row-start-auto tab:col-start-auto"
          :name="item.name"
          @click="emit('remove')"
        />
      </template>
    </div>

    <PrintSizeFields
      v-if="line?.print"
      class="mt-4"
      :item="item"
      :quantity="line.quantity"
      :job="line.print"
      @quantity="emit('quantity', $event)"
      @job="emit('print', $event)"
    />
  </li>
</template>
