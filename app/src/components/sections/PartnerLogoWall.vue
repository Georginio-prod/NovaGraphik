<script setup lang="ts">
import type { Partner } from '@/lib/api'

type PartnerLogo = Pick<Partner, 'id' | 'name' | 'logo_url'>

defineProps<{ partners: PartnerLogo[] }>()

// Cards of one desktop row appear one after the other, then the next row
// starts over, so a long list never makes the last logos wait.
const LOGOS_PER_ROW = 4
const REVEAL_STAGGER_MS = 90

function revealDelay(index: number): number {
  return (index % LOGOS_PER_ROW) * REVEAL_STAGGER_MS
}
</script>

<template>
  <ul class="list-none m-0 p-0 flex flex-wrap justify-center gap-4 tab:gap-5 desk:gap-6">
    <li
      v-for="(partner, index) in partners"
      :key="partner.id"
      v-reveal:scale="revealDelay(index)"
      class="basis-[calc(50%-8px)] tab:basis-[calc(33.333%-13.34px)] desk:basis-[calc(25%-18px)]"
    >
      <div
        class="group relative w-full aspect-[4/3] rounded-lg border border-line overflow-hidden flex items-center justify-center p-4 tab:p-5 shadow-nova-xs transition-[translate,box-shadow,border-color] duration-nova-slow ease-nova-out hover:border-nova-lime hover:shadow-nova-lg motion-safe:hover:-translate-y-1.5"
        :class="partner.logo_url ? 'bg-white' : 'bg-nova-surface'"
      >
        <img
          v-if="partner.logo_url"
          :src="partner.logo_url"
          :alt="partner.name"
          loading="lazy"
          class="max-w-full max-h-full object-contain transition-transform duration-nova-slow ease-nova-out motion-safe:group-hover:scale-[1.06]"
        />
        <span v-else class="text-fg-3 font-glyphic text-[13px] tracking-widest uppercase text-center">{{ partner.name }}</span>
        <span
          aria-hidden="true"
          class="absolute inset-x-0 bottom-0 h-[3px] bg-nova-lime origin-left scale-x-0 transition-transform duration-nova-slow ease-nova-out group-hover:scale-x-100"
        />
      </div>
    </li>
  </ul>
</template>
