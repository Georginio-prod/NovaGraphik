<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePricingFormulas } from '@/composables/useEditable'
import { usePricingGrid } from '@/composables/usePricingGrid'
import { heroFormulas } from '@/lib/pricingFormulas'
import { CALCULATOR_SECTION_ID } from '@/lib/quoteDraft'
import NContainer from '@/components/base/NContainer.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import PricingHero from '@/components/sections/PricingHero.vue'
import PricingCalculator from '@/components/quote/PricingCalculator.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

const { t, locale } = useI18n()

// The hero runs through the packages; the price list is the calculator itself, which
// loads both and where a package picked in the hero is adjusted.
const { items: designFormulas } = usePricingFormulas()
const { items: gridItems } = usePricingGrid()
const formulas = computed(() => heroFormulas(designFormulas.value, gridItems.value, locale.value))

const calculator = ref<InstanceType<typeof PricingCalculator>>()
</script>

<template>
  <div>
    <PricingHero
      :eyebrow="t.pricing.eyebrow"
      :title="t.pricing.title"
      :accent="t.pricing.accent"
      :intro="t.pricing.intro"
      :formulas="formulas"
      @customize="calculator?.pick($event)"
    />

    <section :id="CALCULATOR_SECTION_ID" class="py-14 tab:py-20 bg-nova-fog scroll-mt-[var(--nav-h)]" :aria-label="t.calculator.title">
      <NContainer>
        <NSectionHeader :eyebrow="t.calculator.eyebrow" :title="t.calculator.title" :intro="t.calculator.intro" align="center" :max="680" />
        <PricingCalculator ref="calculator" class="mt-9 tab:mt-11" />
      </NContainer>
    </section>

    <CtaBand />
  </div>
</template>
