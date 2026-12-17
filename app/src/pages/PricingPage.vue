<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useViewport } from '@/composables/useViewport'
import { usePricingFormulas, usePricingItems } from '@/composables/useEditable'
import { groupPricingItems, parsePrice } from '@/lib/quote'
import NContainer from '@/components/base/NContainer.vue'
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

// The packages are shown in the hero; the deadlines and their rates in the calculator.
const FORMULES = computed(() => liveFormulas.value)

// Group the flat pricing_items rows by (group_title, group_icon) for the table.
const PRICE_GROUPS = computed(() => groupPricingItems(liveItems.value))
const ready = computed(() => fLoaded.value && pLoaded.value)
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

    <section class="pt-12 tab:pt-16 pb-16 tab:pb-24 bg-nova-paper">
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
