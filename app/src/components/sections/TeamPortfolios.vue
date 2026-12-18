<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { PortfolioItem } from '@/lib/api'
import NContainer from '@/components/base/NContainer.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import { useI18n } from '@/i18n'

// "Nos portfolios", under the agency's projects: each member's own portfolio
// site, so visitors see the difference between Nova's work and each member's.
// They are the "Portfolio" entries of /espace-nova/portfolio: capture, title and link.
defineProps<{ portfolios: PortfolioItem[] }>()

const { t, localePath } = useI18n()

function linkProps({ external_url, slug }: PortfolioItem) {
  return external_url
    ? { href: external_url, target: '_blank', rel: 'noopener' }
    : { to: localePath(`/portfolio/${slug}`) }
}
</script>

<template>
  <section v-if="portfolios.length" class="py-16 tab:py-24 bg-nova-fog" :aria-label="t.teamPortfolios.title">
    <NContainer>
      <NSectionHeader :eyebrow="t.teamPortfolios.eyebrow" :title="t.teamPortfolios.title" :intro="t.teamPortfolios.intro" align="center" />

      <div class="grid gap-6 tab:grid-cols-2 mt-10 tab:mt-12 max-w-[920px] mx-auto">
        <component
          :is="portfolio.external_url ? 'a' : RouterLink"
          v-for="(portfolio, index) in portfolios"
          :key="portfolio.id"
          v-reveal="index * 90"
          v-bind="linkProps(portfolio)"
          class="group flex flex-col rounded-[20px] overflow-hidden border border-line bg-nova-surface shadow-nova-sm no-underline transition-[box-shadow,translate] duration-nova ease-nova hover:shadow-nova-lg motion-safe:hover:-translate-y-1"
        >
          <div class="aspect-[16/10] overflow-hidden bg-nova-navy">
            <img
              v-if="portfolio.cover_image"
              :src="portfolio.cover_image"
              :alt="portfolio.title"
              loading="lazy"
              class="w-full h-full object-cover object-top transition-transform duration-nova-slow ease-nova-out group-hover:scale-[1.03]"
            />
          </div>
          <div class="flex flex-col gap-2 p-6 tab:p-7 flex-1">
            <span class="font-glyphic text-[11px] font-semibold tracking-[0.2em] uppercase text-nova-teal">{{ t.teamPortfolios.label }}</span>
            <h3 class="font-display font-semibold text-[26px] leading-tight text-fg-1 m-0">{{ portfolio.title }}</h3>
            <span class="mt-3 inline-flex items-center gap-2 text-nova-teal font-semibold text-[14px] transition-[gap] duration-nova group-hover:gap-3">
              {{ t.teamPortfolios.open }} <NIcon name="arrow-up-right" :size="16" />
            </span>
          </div>
        </component>
      </div>
    </NContainer>
  </section>
</template>
