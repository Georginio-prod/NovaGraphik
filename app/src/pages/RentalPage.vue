<script setup lang="ts">
import NButton from '@/components/base/NButton.vue'
import NContainer from '@/components/base/NContainer.vue'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from '@/components/sections/PageHero.vue'
import { useI18n } from '@/i18n'

// "Location de matériel": the equipment Nova shoots and runs events with, soon
// for rent with its prices. Until the catalogue opens, the page announces it and
// sends requests to the contact page.

const CATEGORY_ICONS = ['camera', 'video', 'lightbulb', 'megaphone', 'monitor', 'layers'] as const

const { t } = useI18n()
</script>

<template>
  <div>
    <PageHero :eyebrow="t.rental.eyebrow" :title="t.rental.title" :accent="t.rental.accent" :intro="t.rental.intro" surface="sarcelle-profonde">
      <template #backdrop>
        <div class="absolute right-[6%] top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-nova-lime/10 blur-[130px]" />
      </template>

      <template #actions>
        <span class="inline-flex items-center gap-2 rounded-full bg-nova-lime text-[#042b16] font-semibold text-[13px] tracking-wide px-4 py-2.5">
          <span class="rental__dot w-2 h-2 rounded-full bg-[#042b16]" aria-hidden="true" />
          {{ t.rental.soon }}
        </span>
      </template>

      <ul class="list-none m-0 p-0 grid grid-cols-2 tab:grid-cols-3 gap-3 max-w-[520px] mx-auto">
        <li
          v-for="(category, index) in t.rental.categories"
          :key="category"
          v-reveal:scale="index * 70"
          class="relative aspect-square rounded-xl border border-white/15 bg-white/[0.06] backdrop-blur-sm p-4 flex flex-col justify-between"
        >
          <span class="grid place-items-center w-11 h-11 rounded-full bg-white/10 text-nova-lime">
            <NIcon :name="CATEGORY_ICONS[index % CATEGORY_ICONS.length]" :size="20" />
          </span>
          <span>
            <span class="block font-semibold text-[15px] text-white leading-tight">{{ category }}</span>
            <span class="block text-[12px] text-fg-on-dark-3 mt-1">{{ t.rental.pricesSoon }}</span>
          </span>
        </li>
      </ul>
    </PageHero>

    <section class="py-14 tab:py-20 bg-nova-paper">
      <NContainer>
        <div class="flex flex-col tab:flex-row tab:items-center justify-between gap-6 rounded-[24px] border border-line bg-nova-surface shadow-nova-sm p-7 tab:p-10">
          <div class="max-w-[620px]">
            <h2 class="font-display font-semibold text-[clamp(24px,3vw,32px)] leading-tight text-fg-1 m-0">{{ t.rental.meanwhileTitle }}</h2>
            <p class="text-[15.5px] leading-relaxed text-fg-2 mt-3 mb-0">{{ t.rental.meanwhileText }}</p>
          </div>
          <NButton variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full shrink-0">{{ t.rental.contact }}</NButton>
        </div>
      </NContainer>
    </section>
  </div>
</template>

<style scoped>
.rental__dot {
  animation: rental-pulse 1.8s ease-in-out infinite;
}

@keyframes rental-pulse {
  50% {
    opacity: 0.35;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rental__dot {
    animation: none;
  }
}
</style>
