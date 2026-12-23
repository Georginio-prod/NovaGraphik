<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAutoCycle } from '@/composables/useAutoCycle'
import type { FormulaFamily, HeroFormula } from '@/lib/pricingFormulas'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NOdometer from '@/components/base/NOdometer.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Le compteur": a ticket on blueprint paper runs through the packages, the price
// rolling from one to the next like a meter, a progress line timing each one. The
// lines are grouped by family: design, motion design, event coverage.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  formulas: HeroFormula[]
}>()
/** The visitor wants this package: it is adjusted in the calculator. */
const emit = defineEmits<{ customize: [itemId: number] }>()

const FORMULA_INTERVAL_MS = 4200

const { t } = useI18n()
// The package being read, or about to be picked, does not slip away.
const isHovered = ref(false)
const isFocused = ref(false)
const { activeIndex, goTo, isAutoplaying } = useAutoCycle(
  () => props.formulas.length,
  FORMULA_INTERVAL_MS,
  () => isHovered.value || isFocused.value,
)
const current = computed<HeroFormula | undefined>(() => props.formulas[activeIndex.value])

interface FamilyFormulas {
  id: FormulaFamily
  formulas: { formula: HeroFormula; index: number }[]
}
const families = computed(() => {
  const grouped = new Map<FormulaFamily, FamilyFormulas>()
  props.formulas.forEach((formula, index) => {
    const family = grouped.get(formula.family) ?? { id: formula.family, formulas: [] }
    family.formulas.push({ formula, index })
    grouped.set(formula.family, family)
  })
  return [...grouped.values()]
})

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
      @mouseenter="isHovered = true"
      @mouseleave="isHovered = false"
      @focusin="isFocused = true"
      @focusout="isFocused = false"
    >
      <div class="flex items-center justify-between gap-4 font-glyphic text-[11px] font-semibold uppercase">
        <span class="tracking-[0.18em] text-nova-lime">{{ t.pricing.familyNames[current.family] }}</span>
        <span class="tracking-[0.12em] text-fg-on-dark-3 whitespace-nowrap">{{ position }}</span>
      </div>

      <Transition name="ticket-swap" mode="out-in">
        <div :key="current.itemId" class="mt-4 flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span class="font-display text-[32px] tab:text-[38px] font-semibold leading-tight text-white">{{ current.name }}</span>
          <span
            v-if="current.isPopular"
            class="bg-nova-lime text-[#042b16] text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full"
          >{{ t.pricing.popular }}</span>
        </div>
      </Transition>

      <div class="mt-3 flex items-baseline gap-2.5 text-white">
        <span class="font-display font-bold text-[clamp(52px,6vw,74px)] leading-none">
          <NOdometer :text="current.price" />
        </span>
        <span class="text-sm text-fg-on-dark-2">{{ t.common.currency }}</span>
        <span class="sr-only">{{ current.price }} {{ t.common.currency }}</span>
      </div>
      <p class="m-0 mt-2 text-[13px] text-fg-on-dark-3">{{ t.pricing.priceNotes[current.family] }}</p>

      <Transition name="ticket-swap" mode="out-in">
        <ul :key="current.itemId" class="list-none m-0 mt-5 p-0 flex flex-col gap-2.5 min-h-[140px] tab:min-h-[118px]">
          <li v-for="feature in current.features" :key="feature" class="flex items-start gap-2.5 text-[14px] leading-snug text-fg-on-dark-2">
            <NIcon name="check" :size="15" color="#0cf25d" class="mt-0.5" />{{ feature }}
          </li>
        </ul>
      </Transition>

      <button
        type="button"
        class="mt-5 w-full inline-flex items-center justify-center gap-2 min-h-12 rounded-full border border-nova-lime/50 bg-transparent text-nova-lime font-semibold text-[14px] px-5 cursor-pointer transition-colors duration-nova hover:bg-nova-lime hover:text-[#042b16]"
        @click="emit('customize', current.itemId)"
      >{{ t.pricing.customize }} <NIcon name="arrow-right" :size="16" /></button>

      <div v-if="formulas.length > 1" class="mt-5 flex gap-3">
        <div v-for="family in families" :key="family.id" class="min-w-[46px]" :style="{ flex: `${family.formulas.length} 1 0` }">
          <div class="flex gap-1.5">
            <button
              v-for="{ formula, index } in family.formulas"
              :key="formula.itemId"
              type="button"
              class="flex-1 h-7 grid items-center bg-transparent border-0 cursor-pointer p-0"
              :aria-label="`${t.pricing.familyNames[family.id]} : ${formula.name}`"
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
            </button>
          </div>
          <button
            type="button"
            class="block h-7 p-0 border-0 bg-transparent text-left text-[12px] font-semibold cursor-pointer transition-colors duration-nova hover:text-white"
            :class="family.id === current.family ? 'text-white' : 'text-fg-on-dark-3'"
            @click="goTo(family.formulas[0].index)"
          >{{ t.pricing.families[family.id] }}</button>
        </div>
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
