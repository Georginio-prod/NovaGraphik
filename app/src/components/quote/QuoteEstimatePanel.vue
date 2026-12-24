<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useTimeoutFn } from '@vueuse/core'
import { useContacts, whatsappHref } from '@/composables/useContacts'
import { track } from '@/lib/analytics'
import {
  deadlineLabel,
  describeTotalChange,
  formatAdjustmentRate,
  formatAmount,
  formatPrice,
  formatRange,
  formatSignedRange,
  lineLabel,
  quoteSummary,
  type Deadline,
  type QuoteEstimate,
} from '@/lib/quote'
import NIcon from '@/components/base/NIcon.vue'
import NOdometer from '@/components/base/NOdometer.vue'
import { useI18n } from '@/i18n'

// Dark side of the calculator: the estimate follows each choice and stays in view
// while the visitor goes through the list. It can also leave straight on WhatsApp.
// The default slot holds the main action, above the WhatsApp link.
const props = defineProps<{ estimate: QuoteEstimate; deadline: Deadline; icon: string }>()

const TOTAL_CHANGE_VISIBLE_MS = 1800

const { phone } = useContacts()
const { t } = useI18n()

const total = computed(() => props.estimate.total)
const hasLines = computed(() => props.estimate.lines.length > 0)
const hasRange = computed(() => Boolean(total.value && total.value.max > total.value.min))
const placeholder = computed(() => (hasLines.value ? t.value.quote.onQuote : t.value.quote.pickService))
// Screen readers get the final figure once; the rolling digits are visual only.
const announcedTotal = computed(() => (total.value ? formatRange(total.value) : placeholder.value))

// The upper bound outlives its range so it stays readable while its line folds away.
const upperBound = ref(0)
watch(
  total,
  (next) => {
    if (next && next.max > next.min) upperBound.value = next.max
  },
  { immediate: true },
)

// Each change of the total flashes how much it moved ("+50 000 FCFA").
const totalChange = ref<{ id: number; label: string } | null>(null)
const { start: scheduleTotalChangeHide } = useTimeoutFn(
  () => (totalChange.value = null),
  TOTAL_CHANGE_VISIBLE_MS,
  { immediate: false },
)
watch(total, (next, previous) => {
  const label = describeTotalChange(previous ?? null, next)
  if (!label) return
  totalChange.value = { id: (totalChange.value?.id ?? 0) + 1, label }
  scheduleTotalChangeHide()
})

const whatsappLink = computed(() => whatsappHref(phone.value, quoteSummary(props.estimate, props.deadline)))

function trackWhatsappShare() {
  track('quote_estimate_shared', {
    channel: 'whatsapp',
    line_count: props.estimate.lines.length,
    deadline_adjustment_rate: props.deadline.priceAdjustmentRate,
  })
}
</script>

<template>
  <aside class="relative overflow-clip bg-nova-navy-900 text-fg-on-dark-2" :aria-label="t.quote.estimateLabel">
    <img
      src="/assets/compass-mark-white.png"
      alt=""
      class="absolute -right-16 -top-16 w-64 opacity-[0.08] pointer-events-none"
    />
    <div class="relative p-6 tab:p-7 flex flex-col gap-5 tab:sticky tab:top-[calc(var(--nav-h)+24px)]">
      <div class="w-12 h-12 rounded-full bg-white/10 grid place-items-center text-nova-lime">
        <Transition
          mode="out-in"
          enter-active-class="transition duration-200 ease-nova"
          leave-active-class="transition duration-150 ease-nova"
          enter-from-class="opacity-0 scale-75"
          leave-to-class="opacity-0 scale-75"
        >
          <NIcon :key="icon" :name="icon" :size="22" />
        </Transition>
      </div>

      <div>
        <div class="flex items-center justify-between gap-3 min-h-6">
          <div class="font-glyphic text-[11px] font-semibold tracking-[0.2em] uppercase text-fg-on-dark-3">{{ t.quote.estimate }}</div>
          <span class="grid justify-items-end" aria-hidden="true">
            <Transition
              enter-active-class="transition duration-300 ease-nova-out"
              leave-active-class="transition duration-300 ease-nova"
              enter-from-class="opacity-0 translate-y-1.5 scale-95"
              leave-to-class="opacity-0 -translate-y-1.5"
            >
              <span
                v-if="totalChange"
                :key="totalChange.id"
                class="[grid-area:1/1] rounded-full bg-white/10 px-2.5 py-0.5 text-[12px] font-semibold text-white tabular-nums whitespace-nowrap"
              >{{ totalChange.label }}</span>
            </Transition>
          </span>
        </div>

        <div class="mt-1 text-nova-lime" aria-hidden="true">
          <Transition
            mode="out-in"
            enter-active-class="transition duration-300 ease-nova-out"
            leave-active-class="transition duration-150 ease-nova"
            enter-from-class="opacity-0 translate-y-1"
            leave-to-class="opacity-0"
          >
            <div
              v-if="total"
              key="figure"
              class="flex flex-wrap items-baseline gap-x-2 font-display font-semibold leading-[1.1] text-[clamp(34px,3.4vw,46px)]"
            >
              <NOdometer :text="formatAmount(total.min)" />
              <span class="text-[0.5em] tracking-wide">{{ t.common.currency }}</span>
            </div>
            <div v-else key="placeholder" class="font-display font-semibold leading-[1.1] text-[28px] py-1.5">
              {{ placeholder }}
            </div>
          </Transition>

          <div
            class="grid transition-[grid-template-rows,opacity] duration-500 ease-nova-out"
            :class="hasRange ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
          >
            <div class="overflow-hidden">
              <div class="pt-1 text-[15px] font-medium text-fg-on-dark-2">
                {{ t.quote.upTo }} <NOdometer :text="formatAmount(upperBound)" class="text-white" /> {{ t.common.currency }}
              </div>
            </div>
          </div>
        </div>
        <span class="sr-only" aria-live="polite">{{ announcedTotal }}</span>
        <div v-if="estimate.hasOnQuote" class="text-[12.5px] mt-1.5">{{ t.quote.excludingOnQuote }}</div>
      </div>

      <TransitionGroup
        tag="ul"
        class="relative list-none m-0 p-0 flex flex-col gap-2.5 text-[14px]"
        move-class="transition-transform duration-300 ease-nova"
        enter-active-class="transition duration-300 ease-nova-out"
        leave-active-class="absolute inset-x-0 transition duration-200 ease-nova"
        enter-from-class="opacity-0 -translate-x-3"
        leave-to-class="opacity-0 translate-x-3"
      >
        <li
          v-for="line in estimate.lines"
          :key="line.name"
          class="flex justify-between gap-3 border-b border-white/10 pb-2.5"
        >
          <span class="min-w-0">{{ lineLabel(line) }}</span>
          <span class="text-white whitespace-nowrap tabular-nums">{{ formatPrice(line.price) }}</span>
        </li>
        <li key="deadline" class="flex flex-col gap-0.5">
          <span class="flex justify-between gap-3">
            <span class="min-w-0">{{ t.quote.deadline }} {{ deadlineLabel(deadline) }}</span>
            <span
              class="whitespace-nowrap transition-colors duration-nova"
              :class="estimate.adjustment ? 'text-nova-lime' : 'text-white'"
            >{{ estimate.adjustment ? formatAdjustmentRate(deadline.priceAdjustmentRate) : t.quote.noSurcharge }}</span>
          </span>
          <span v-if="estimate.adjustment" class="text-[12.5px] text-fg-on-dark-3 tabular-nums">
            {{ t.quote.surchargeAmount }} {{ formatSignedRange(estimate.adjustment) }}
          </span>
          <span v-if="estimate.linesWithoutDiscount.length" class="text-[12.5px] text-fg-on-dark-3">
            {{ t.quote.withoutDiscount }} {{ estimate.linesWithoutDiscount.map(({ name }) => name).join(', ') }}
          </span>
        </li>
      </TransitionGroup>

      <slot />

      <div v-if="hasLines" class="flex flex-col gap-2.5 pt-3">
        <p class="m-0 text-[12.5px] text-fg-on-dark-3">{{ t.quote.talkNow }}</p>
        <a
          :href="whatsappLink"
          target="_blank"
          rel="noopener"
          class="inline-flex items-center justify-center gap-2 rounded-full border border-nova-lime/50 text-nova-lime font-semibold text-[14px] px-5 py-3 no-underline transition-colors duration-nova hover:bg-nova-lime hover:text-[#042b16]"
          @click="trackWhatsappShare"
        >{{ t.quote.sendWhatsapp }} <NIcon name="arrow-up-right" :size="16" /></a>
      </div>
    </div>
  </aside>
</template>
