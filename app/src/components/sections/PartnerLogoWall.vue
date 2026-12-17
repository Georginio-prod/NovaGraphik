<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import type { Partner } from '@/lib/api'
import { partnerLink, wallFillers } from '@/lib/partners'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

type PartnerLogo = Pick<Partner, 'id' | 'name' | 'logo_url'>

const props = defineProps<{ partners: PartnerLogo[] }>()

const { t, localePath } = useI18n()

// 4 columns from the tablet up, 2 on a phone. The last row is completed with
// the partner count and « Devenir partenaire », so every row is full.
const COLUMNS = 4
const fillers = computed(() => wallFillers(props.partners.length, COLUMNS))
// Placeholder tiles (while loading) have no name: they do not count.
const partnerCount = computed(() => props.partners.filter((partner) => partner.name).length)

// Tiles of one row appear one after the other, then the next row starts over.
const REVEAL_STAGGER_MS = 70
const revealDelay = (index: number) => (index % COLUMNS) * REVEAL_STAGGER_MS

// A partner with a page opens it in a new tab when its logo is clicked.
const tiles = computed(() => props.partners.map((partner) => ({ partner, link: partner.name ? partnerLink(partner.name) : null })))

const TILE = 'relative w-full aspect-square rounded-lg overflow-hidden flex items-center justify-center'
</script>

<template>
  <ul class="list-none m-0 p-0 grid grid-cols-2 tab:grid-cols-4 gap-3 tab:gap-4">
    <li v-for="({ partner, link }, index) in tiles" :key="partner.id" v-reveal:scale="revealDelay(index)">
      <component
        :is="link ? 'a' : 'div'"
        :href="link ?? undefined"
        :target="link ? '_blank' : undefined"
        :rel="link ? 'noopener noreferrer' : undefined"
        :aria-label="link ? t.partners.visitPartner.replace('{name}', partner.name) : undefined"
        :class="[
          TILE,
          'group border border-line p-3 shadow-nova-xs transition-[translate,box-shadow,border-color] duration-nova-slow ease-nova-out hover:border-nova-lime hover:shadow-nova-lg motion-safe:hover:-translate-y-1',
          link && 'no-underline cursor-pointer focus-visible:outline-none focus-visible:border-nova-lime focus-visible:ring-2 focus-visible:ring-nova-lime',
          partner.logo_url ? 'bg-white' : 'bg-nova-surface',
        ]"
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
          v-if="link"
          aria-hidden="true"
          class="absolute right-2 top-2 grid place-items-center w-7 h-7 rounded-full bg-nova-navy-900 text-nova-lime opacity-0 scale-75 transition-[opacity,scale] duration-nova ease-nova-out group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100"
        >
          <NIcon name="arrow-up-right" :size="15" />
        </span>
        <span
          aria-hidden="true"
          class="absolute inset-x-0 bottom-0 h-[3px] bg-nova-lime origin-left scale-x-0 transition-transform duration-nova-slow ease-nova-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
      </component>
    </li>

    <li v-for="(filler, index) in fillers" :key="filler" v-reveal:scale="revealDelay(partners.length + index)">
      <div v-if="filler === 'count'" :class="[TILE, 'flex-col gap-2 p-3 text-center bg-nova-navy text-white']">
        <span class="font-display font-semibold text-[clamp(32px,3.4vw,44px)] leading-none">{{ partnerCount || '' }}</span>
        <span class="text-[12.5px] leading-snug text-white/75 max-w-[12ch]">{{ t.partners.wallCount }}</span>
      </div>
      <RouterLink
        v-else-if="filler === 'join'"
        :to="localePath('/contact')"
        :class="[
          TILE,
          'group flex-col gap-2.5 p-3 text-center no-underline bg-nova-lime text-[#042b16] font-semibold text-[14px] leading-snug transition-[filter,translate] duration-nova hover:brightness-105 motion-safe:hover:-translate-y-1',
        ]"
      >
        <span class="grid place-items-center w-10 h-10 rounded-full bg-[#042b16] text-nova-lime">
          <NIcon name="arrow-up-right" :size="18" />
        </span>
        {{ t.partners.becomePartner }}
      </RouterLink>
      <div v-else :class="[TILE, 'p-3 text-center border-2 border-dashed border-line-strong text-fg-3 text-[13px]']">
        {{ t.partners.wallYours }}
      </div>
    </li>
  </ul>
</template>
