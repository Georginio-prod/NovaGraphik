<script setup lang="ts">
import { computed } from 'vue'
import type { PricingFormula } from '@/lib/api'
import { useAutoCycle } from '@/composables/useAutoCycle'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NOdometer from '@/components/base/NOdometer.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Le compteur": a ticket on blueprint paper runs through the packages, the price
// rolling from one to the next like a meter, a progress line timing each one.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  formulas: PricingFormula[]
}>()

const FORMULA_INTERVAL_MS = 4200

const { t } = useI18n()
const { activeIndex, goTo, isAutoplaying } = useAutoCycle(() => props.formulas.length, FORMULA_INTERVAL_MS)
const current = computed<PricingFormula | undefined>(() => props.formulas[activeIndex.value])
const features = computed(() => current.value?.features ?? [])

const twoDigits = (value: number) => String(value).padStart(2, '0')
const position = computed(() => `${twoDigits(activeIndex.value + 1)} / ${twoDigits(props.formulas.length)}`)
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="marine">
    <template #backdrop>
      <div class="pricing-hero__grid absolute -inset-16" />
      <div class="absolute right-[8%] top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-nova-lime/10 blur-[130px]" />
    </template>

    <template #actions>
      <NButton variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full">{{ t.common.requestQuote }}</NButton>
    </template>

    <div
      v-if="current"
      class="pricing-ticket relative mx-auto w-full max-w-[440px] rounded-xl border border-white/15 bg-nova-navy-900/55 backdrop-blur-md p-7 tab:p-9 shadow-[0_40px_80px_rgba(0,0,0,0.35)]"
    >
      <div class="flex items-center justify-between gap-4">
        <span class="font-glyphic text-[11px] font-semibold tracking-[0.22em] uppercase text-nova-lime">
          {{ t.pricing.formula }} · {{ position }}
        </span>
        <span
          class="bg-nova-lime text-[#042b16] text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full transition-opacity duration-nova"
          :class="current.is_hot ? 'opacity-100' : 'opacity-0'"
          :aria-hidden="!current.is_hot"
        >{{ t.pricing.popular }}</span>
      </div>

      <Transition name="ticket-swap" mode="out-in">
        <div :key="current.id ?? current.name" class="font-display text-[32px] tab:text-[38px] font-semibold leading-tight text-white mt-5">
          {{ current.name }}
        </div>
      </Transition>

      <div class="mt-3 flex items-baseline gap-2.5 text-white">
        <span class="font-display font-bold text-[clamp(52px,6vw,74px)] leading-none">
          <NOdometer :text="current.price" />
        </span>
        <span class="text-sm text-fg-on-dark-2">{{ t.common.currency }}</span>
        <span class="sr-only">{{ current.price }} {{ t.common.currency }}</span>
      </div>

      <Transition name="ticket-swap" mode="out-in">
        <ul :key="current.id ?? current.name" class="list-none m-0 mt-6 p-0 flex flex-col gap-2.5 min-h-[118px]">
          <li v-for="feature in features" :key="feature" class="flex items-center gap-2.5 text-[14px] text-fg-on-dark-2">
            <NIcon name="check" :size="15" color="#0cf25d" />{{ feature }}
          </li>
        </ul>
      </Transition>

      <div v-if="formulas.length > 1" class="mt-7 flex gap-2">
        <button
          v-for="(formula, index) in formulas"
          :key="formula.id ?? formula.name"
          type="button"
          class="flex-1 min-h-11 flex flex-col items-stretch gap-2 bg-transparent border-0 cursor-pointer p-0 pt-2 text-left"
          :aria-current="index === activeIndex"
          @click="goTo(index)"
        >
          <span class="relative block w-full h-1 rounded-full bg-white/20 overflow-hidden">
            <span
              v-if="index === activeIndex"
              :key="activeIndex"
              class="absolute inset-y-0 left-0 rounded-full bg-nova-lime"
              :class="isAutoplaying ? 'pricing-ticket__progress' : 'w-full'"
              :style="{ animationDuration: `${FORMULA_INTERVAL_MS}ms` }"
            />
          </span>
          <span
            class="text-[12px] font-semibold transition-colors duration-nova"
            :class="index === activeIndex ? 'text-white' : 'text-fg-on-dark-3'"
          >{{ formula.name }}</span>
        </button>
      </div>
    </div>
  </PageHero>
</template>

<style scoped>
.pricing-hero__grid {
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.07) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.07) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: radial-gradient(ellipse 65% 70% at 68% 50%, #000 15%, transparent 75%);
  animation: pricing-grid-pan 26s linear infinite;
}

.pricing-ticket__progress {
  animation-name: pricing-progress;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

.ticket-swap-enter-active,
.ticket-swap-leave-active {
  transition:
    opacity 260ms var(--ease-nova),
    transform 260ms var(--ease-nova);
}
.ticket-swap-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.ticket-swap-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

@keyframes pricing-grid-pan {
  to {
    transform: translate(64px, 64px);
  }
}
@keyframes pricing-progress {
  from {
    width: 0;
  }
  to {
    width: 100%;
  }
}
</style>
