<script setup lang="ts">
import { computed } from 'vue'
import type { Partner } from '@/lib/api'
import { balancedColumns } from '@/lib/partners'

type PartnerLogo = Pick<Partner, 'id' | 'name' | 'logo_url'>

const props = defineProps<{ partners: PartnerLogo[] }>()

// A tidy grid of equal tiles whose rows are all full when the count allows it
// (10 logos: 5 + 5 from the tablet up, 2 per row on a phone).
const columns = computed(() => ({
  '--columns-phone': balancedColumns(props.partners.length, 2, 3),
  '--columns-wide': balancedColumns(props.partners.length, 3, 5),
}))

// Tiles of one row appear one after the other, then the next row starts over.
const REVEAL_STAGGER_MS = 70
const revealDelay = (index: number) => (index % Number(columns.value['--columns-wide'])) * REVEAL_STAGGER_MS
</script>

<template>
  <ul
    class="list-none m-0 p-0 grid gap-3 grid-cols-[repeat(var(--columns-phone),minmax(0,1fr))] tab:grid-cols-[repeat(var(--columns-wide),minmax(0,1fr))]"
    :style="columns"
  >
    <li v-for="(partner, index) in partners" :key="partner.id" v-reveal:scale="revealDelay(index)">
      <div
        class="group relative w-full aspect-square rounded-lg border border-line overflow-hidden flex items-center justify-center p-2.5 shadow-nova-xs transition-[translate,box-shadow,border-color] duration-nova-slow ease-nova-out hover:border-nova-lime hover:shadow-nova-lg motion-safe:hover:-translate-y-1"
        :class="partner.logo_url ? 'bg-white' : 'bg-nova-surface'"
        :title="partner.name"
      >
        <img
          v-if="partner.logo_url"
          :src="partner.logo_url"
          :alt="partner.name"
          loading="lazy"
          class="max-w-full max-h-full object-contain transition-transform duration-nova-slow ease-nova-out motion-safe:group-hover:scale-[1.06]"
        />
        <span v-else class="text-fg-3 font-glyphic text-[12px] tracking-widest uppercase text-center">{{ partner.name }}</span>
        <span
          aria-hidden="true"
          class="absolute inset-x-0 bottom-0 h-[3px] bg-nova-lime origin-left scale-x-0 transition-transform duration-nova-slow ease-nova-out group-hover:scale-x-100"
        />
      </div>
    </li>
  </ul>
</template>
