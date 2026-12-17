<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useViewport } from '@/composables/useViewport'
import { usePricingFormulas, usePricingItems } from '@/composables/useEditable'
import {
  DEADLINES,
  STANDARD_DEADLINE,
  WEEK_DEADLINE,
  deadlineLabel,
  formatAdjustmentRate,
  groupPricingItems,
  parsePrice,
} from '@/lib/quote'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import PricingHero from '@/components/sections/PricingHero.vue'
import PricingCalculator from '@/components/quote/PricingCalculator.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

const { isMobile } = useViewport()
const { t } = useI18n()

const { items: liveFormulas, loaded: fLoaded, load: loadFormulas } = usePricingFormulas()
const { items: liveItems, loaded: pLoaded, load: loadItems } = usePricingItems()
onMounted(() => { loadFormulas(); loadItems() })

const FORMULES = computed(() => liveFormulas.value)

// Group the flat pricing_items rows by (group_title, group_icon) for the table.
const PRICE_GROUPS = computed(() => groupPricingItems(liveItems.value))
const ready = computed(() => fLoaded.value && pLoaded.value)

// Groups left out of the one-week discount, named under the deadline cards.
const groupsWithoutWeekDiscount = computed(() =>
  PRICE_GROUPS.value
    .filter(({ items }) => items.some(({ group_week_discount }) => !group_week_discount))
    .map(({ title }) => title),
)
</script>

<template>
  <div>
    <PricingHero
      :eyebrow="t.pricing.eyebrow"
      :title="t.pricing.title"
      :accent="t.pricing.accent"
      :intro="t.pricing.intro"
      :formulas="FORMULES"
    />

    <section class="py-11 tab:py-16 pb-10 bg-nova-paper">
      <NContainer>
        <NSectionHeader :eyebrow="t.pricing.formulasEyebrow" :title="t.pricing.formulasTitle" align="center" />
        <div class="grid gap-[22px] mt-8 tab:mt-12 items-stretch grid-cols-1 tab:grid-cols-2 desk:grid-cols-3">
          <div
            v-for="(f, i) in FORMULES"
            :key="f.id ?? f.name"
            v-reveal="i * 80"
            class="relative flex flex-col rounded-xl p-[34px_30px] border shadow-nova-sm"
            :class="
              f.is_hot
                ? 'bg-gradient-to-br from-nova-navy to-nova-teal-deep border-transparent shadow-nova-lg scale-[1.04] max-tab:scale-100'
                : 'bg-nova-surface border-line'
            "
          >
            <span
              v-if="f.is_hot"
              class="absolute top-[18px] right-[18px] bg-nova-lime text-[#042b16] text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full"
            >{{ t.pricing.popular }}</span>
            <NEyebrow :on-dark="!!f.is_hot">{{ t.pricing.formula }}</NEyebrow>
            <h3
              class="font-display text-[30px] font-semibold my-2 mb-3.5"
              :class="f.is_hot ? 'text-white' : 'text-fg-1'"
            >{{ f.name }}</h3>
            <div class="flex items-baseline gap-1.5 mb-[22px]">
              <span
                class="font-display text-[40px] font-bold"
                :class="f.is_hot ? 'text-white' : 'text-fg-1'"
              >{{ f.price }}</span>
              <span class="text-[13px]" :class="f.is_hot ? 'text-fg-on-dark-2' : 'text-fg-3'">{{ t.common.currency }}</span>
            </div>
            <div class="flex flex-col gap-[11px] mb-[26px] flex-1">
              <div
                v-for="feat in (f.features || [])"
                :key="feat"
                class="flex items-center gap-2 text-[13.5px]"
                :class="f.is_hot ? 'text-fg-on-dark-2' : 'text-fg-2'"
              >
                <NIcon name="check" :size="15" color="#0cf25d" />{{ feat }}
              </div>
            </div>
            <NButton :variant="f.is_hot ? 'accent' : 'ghost'" to="/contact" block>{{ t.common.requestQuote }}</NButton>
          </div>
        </div>
      </NContainer>
    </section>

    <section class="pt-6 pb-4 bg-nova-paper" aria-labelledby="deadlines-title">
      <NContainer>
        <h2 id="deadlines-title" class="font-display text-2xl font-semibold m-0 mb-4 text-fg-1">{{ t.pricing.deadlinesTitle }}</h2>
        <div class="grid grid-cols-1 tab:grid-cols-3 gap-3">
          <div
            v-for="deadline in DEADLINES"
            :key="deadline.id"
            class="rounded-lg border p-5 flex flex-col gap-1"
            :class="deadline === STANDARD_DEADLINE ? 'bg-nova-navy border-nova-navy text-white' : 'bg-nova-surface border-line text-fg-1'"
          >
            <span class="font-semibold text-[15px]">{{ deadlineLabel(deadline) }}</span>
            <span
              class="font-display text-[26px] font-bold"
              :class="deadline === STANDARD_DEADLINE ? 'text-nova-lime' : 'text-nova-teal'"
            >{{ deadline.priceAdjustmentRate ? formatAdjustmentRate(deadline.priceAdjustmentRate) : t.pricing.standardPrice }}</span>
          </div>
        </div>
        <p v-if="groupsWithoutWeekDiscount.length" class="text-[13px] text-fg-3 mt-3 mb-0">
          {{ t.pricing.weekDiscountExcluded(deadlineLabel(WEEK_DEADLINE), groupsWithoutWeekDiscount.join(', ')) }}
        </p>
      </NContainer>
    </section>

    <section class="pt-10 pb-16 tab:pb-24 bg-nova-paper">
      <NContainer>
        <div v-for="g in PRICE_GROUPS" :key="g.title" class="mb-10">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-[38px] h-[38px] rounded-md bg-nova-navy grid place-items-center">
              <NIcon :name="g.icon" :size="18" color="#fff" />
            </div>
            <h3 class="font-display text-2xl font-semibold m-0 text-fg-1">{{ g.title }}</h3>
          </div>
          <div class="bg-nova-surface border border-line rounded-lg overflow-hidden shadow-nova-xs">
            <div
              v-for="r in g.items"
              :key="r.id ?? r.name"
              class="border-t border-line first:border-t-0"
              :class="
                isMobile
                  ? 'grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 px-4 py-3.5'
                  : 'grid grid-cols-[1.1fr_1.4fr_auto] gap-4 items-center px-[22px] py-4'
              "
            >
              <div class="font-semibold text-[14.5px] text-fg-1">{{ r.name }}</div>
              <div v-if="!isMobile" class="text-[13px] text-fg-3 leading-normal">{{ r.description }}</div>
              <div
                class="font-sans font-bold text-[15px] text-nova-teal whitespace-nowrap text-right"
                :class="isMobile && 'col-start-2 row-span-2 row-start-1'"
              >
                {{ r.price }}<span v-if="parsePrice(r.price).kind === 'range'" class="text-[11px] font-medium text-fg-3 ml-1">{{ t.common.currency }}</span>
              </div>
              <div v-if="isMobile" class="text-xs text-fg-3 leading-snug col-start-1">{{ r.description }}</div>
            </div>
          </div>
        </div>
        <p v-if="!ready" class="text-fg-3 text-center text-[13px]">{{ t.pricing.loading }}</p>
      </NContainer>
    </section>

    <section id="simulateur" class="py-16 tab:py-24 bg-nova-fog scroll-mt-[var(--nav-h)]" :aria-label="t.calculator.title">
      <NContainer>
        <NSectionHeader :eyebrow="t.calculator.eyebrow" :title="t.calculator.title" :intro="t.calculator.intro" align="center" :max="720" />
        <PricingCalculator v-reveal class="mt-10 tab:mt-12" />
      </NContainer>
    </section>

    <CtaBand />
  </div>
</template>
