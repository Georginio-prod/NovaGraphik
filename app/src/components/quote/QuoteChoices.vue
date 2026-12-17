<script setup lang="ts">
import {
  DEADLINES,
  deadlineLabel,
  formatAdjustmentRate,
  formatPrice,
  parsePrice,
  type Deadline,
  type PricingGroup,
} from '@/lib/quote'
import NIcon from '@/components/base/NIcon.vue'
import NPill from '@/components/base/NPill.vue'
import QuoteStep from './QuoteStep.vue'
import { useI18n } from '@/i18n'

// Steps 1 and 2 of the quote request: prestations picked from the public pricing
// grid, then the deadline.
defineProps<{ groups: PricingGroup[] }>()
const activeGroup = defineModel<PricingGroup>('activeGroup', { required: true })
const selectedIds = defineModel<number[]>('selectedIds', { required: true })
const deadline = defineModel<Deadline>('deadline', { required: true })
const { t } = useI18n()

function isSelected(id: number) {
  return selectedIds.value.includes(id)
}

function toggleItem(id: number) {
  selectedIds.value = isSelected(id)
    ? selectedIds.value.filter((selectedId) => selectedId !== id)
    : [...selectedIds.value, id]
}
</script>

<template>
  <QuoteStep :number="1" :title="t.quote.stepProject">
    <div class="flex gap-2 flex-wrap">
      <NPill
        v-for="group in groups"
        :key="group.title"
        type="button"
        :active="group.title === activeGroup.title"
        :aria-pressed="group.title === activeGroup.title"
        @click="activeGroup = group"
      >{{ group.title }}</NPill>
    </div>
    <div class="grid grid-cols-1 gap-2 tab:grid-cols-2">
      <button
        v-for="item in activeGroup.items"
        :key="item.id"
        type="button"
        :aria-pressed="isSelected(item.id)"
        class="text-left rounded-md border px-3.5 py-3 min-h-11 flex gap-3 items-start cursor-pointer transition-[color,background-color,border-color,scale] duration-nova active:scale-[0.98]"
        :class="
          isSelected(item.id)
            ? 'bg-nova-navy border-nova-navy text-white'
            : 'bg-nova-surface border-line-strong text-fg-1 hover:border-nova-teal'
        "
        @click="toggleItem(item.id)"
      >
        <span class="mt-0.5 shrink-0 grid">
          <Transition
            enter-active-class="transition duration-300 ease-nova-out"
            leave-active-class="transition duration-150 ease-nova"
            enter-from-class="opacity-0 scale-50 -rotate-45"
            leave-to-class="opacity-0 scale-50"
          >
            <NIcon
              :key="isSelected(item.id) ? 'check' : 'plus'"
              :name="isSelected(item.id) ? 'check' : 'plus'"
              :size="16"
              class="[grid-area:1/1]"
            />
          </Transition>
        </span>
        <span class="flex flex-col gap-0.5">
          <span class="text-[14px] font-semibold leading-snug">{{ item.name }}</span>
          <span class="text-[12.5px]" :class="isSelected(item.id) ? 'text-fg-on-dark-2' : 'text-fg-2'">
            {{ formatPrice(parsePrice(item.price)) }}
          </span>
        </span>
      </button>
    </div>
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
</template>
