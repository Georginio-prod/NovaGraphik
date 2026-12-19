<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useViewport } from '@/composables/useViewport'
import { useSiteContent } from '@/composables/useSiteContent'
import NContainer from '@/components/base/NContainer.vue'
import NButton from '@/components/base/NButton.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import { novaGrad } from '@/lib/gradients'
import { pickBackdrops } from '@/lib/hero'
import HomeHero from '@/components/sections/HomeHero.vue'
import ServiceCard from '@/components/sections/ServiceCard.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { RouterLink } from 'vue-router'
import CmsContentSection from '@/components/sections/CmsContentSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import TeamOrgChart from '@/components/sections/TeamOrgChart.vue'
import ServiceAreaSection from '@/components/sections/ServiceAreaSection.vue'
import HomeFaqSection from '@/components/sections/HomeFaqSection.vue'
import { useTeam } from '@/composables/useTeam'
import { usePortfolio } from '@/composables/usePortfolio'
import { useServices } from '@/composables/useEditable'
import { useI18n } from '@/i18n'

const { isMobile, isTablet } = useViewport()
const { t, localePath } = useI18n()

// Services are editable from /espace-nova/services and loaded from the API.
// The static fallback keeps the home rendering correctly while the API loads.
const { items: liveServices, loaded: servicesLoaded, load: loadServices } = useServices()
const SERVICES = computed(() =>
  servicesLoaded.value && liveServices.value.length ? liveServices.value : t.value.home.servicesFallback,
)

const servicesCols = computed(() =>
  isMobile.value || isTablet.value ? 'repeat(2,1fr)' : 'repeat(4,1fr)',
)

const site = useSiteContent('home')
const { customSections } = site
const { members: teamMembers, load: loadTeam } = useTeam()
const { items: portfolioItems, load: loadPortfolio } = usePortfolio()
onMounted(() => {
  site.load()
  loadTeam()
  loadPortfolio()
  loadServices()
})

const HERO_BACKDROP_COUNT = 4
const heroBackdrops = computed(() => pickBackdrops(portfolioItems.value, HERO_BACKDROP_COUNT))

// Distinct categories with the first item's cover as the category card image —
// these become the home portfolio teaser cards.
const categoryCovers = computed(() => {
  const seen = new Set<string>()
  const out: { category: string; cover: string }[] = []
  for (const it of portfolioItems.value) {
    if (it.category && !seen.has(it.category)) {
      seen.add(it.category)
      out.push({ category: it.category, cover: it.cover_image || '' })
    }
  }
  return out
})

// The "Qui sommes-nous" section is rendered right after the Hero, in a fixed
// narrative slot — all other custom CMS sections still render after the team.
const ABOUT_TYPE = 'Qui sommes-nous'
const aboutSection = computed(() => customSections.value.find((s) => s.type === ABOUT_TYPE))
const trailingSections = computed(() => customSections.value.filter((s) => s.type !== ABOUT_TYPE))
</script>

<template>
  <div>
    <HomeHero
      :eyebrow="t.home.heroEyebrow"
      :title="site.title('Hero', t.home.heroTitle)"
      :accent="t.home.heroAccent"
      :subtitle="site.body('Hero', t.home.heroSubtitle)"
      :backdrops="heroBackdrops"
    />

    <!-- Qui sommes-nous (after Hero, before Services) -->
    <AboutSection v-if="aboutSection" :section="aboutSection" :team-count="teamMembers.length" />

    <section class="py-16 tab:py-24 bg-nova-paper">
      <NContainer>
        <NSectionHeader
          :eyebrow="t.home.servicesEyebrow"
          :title="site.title('Services', t.home.servicesTitle)"
          :intro="site.body('Services', t.home.servicesIntro)"
        />
        <div class="grid gap-[18px] mt-8 tab:mt-12" :style="{ gridTemplateColumns: servicesCols }">
          <ServiceCard
            v-for="(s, i) in SERVICES"
            :key="s.title"
            v-reveal:scale="i * 60"
            :icon="s.icon"
            :title="s.title"
            :desc="s.description"
          />
        </div>
      </NContainer>
    </section>

    <section class="pb-16 tab:pb-24 bg-nova-paper">
      <NContainer>
        <div class="flex justify-between items-end mb-10">
          <NSectionHeader :eyebrow="t.home.portfolioEyebrow" :title="site.title('Portfolios', t.home.portfolioTitle)" />
          <NButton v-if="!isMobile" variant="ghost" icon="arrow-right" to="/portfolios">{{ t.common.seeAll }}</NButton>
        </div>
        <!-- Asymmetric mosaic: 1 big + 4 small. 2 cells get a real cover photo,
             the other 3 stay as branded placeholders until more visuals come. -->
        <div
          class="grid gap-[18px]"
          :class="isMobile ? 'grid-cols-1' : 'grid-cols-[1.5fr_1fr_1fr] grid-rows-[200px_200px]'"
        >
          <template v-for="(cell, i) in categoryCovers.slice(0, 5)" :key="cell.category">
            <RouterLink
              :to="localePath(`/portfolios?cat=${encodeURIComponent(cell.category)}`)"
              v-reveal="(i % 3) * 70"
              class="relative block rounded-lg overflow-hidden no-underline group"
              :class="!isMobile && i === 0 && 'row-span-2'"
              :style="{ height: isMobile ? (i === 0 ? '240px' : '180px') : '100%', background: novaGrad(i + 1) }"
            >
              <!-- Show the category cover when available; the branded gradient
                   stays as the fallback. On a broken image we hide the <img>
                   so the gradient behind shows. -->
              <template v-if="cell.cover">
                <img
                  :src="cell.cover"
                  :alt="cell.category"
                  class="absolute inset-0 w-full h-full object-cover transition-transform duration-nova-slow ease-nova group-hover:scale-105"
                  @error="($event.target as HTMLImageElement).style.display = 'none'"
                />
                <div class="absolute inset-0 bg-gradient-to-t from-nova-navy-900/85 via-nova-navy-900/30 to-transparent" />
              </template>
              <NPlaceholder v-else :idx="i + 1" :height="'100%'" radius="rounded-none" />
              <div class="absolute inset-x-0 bottom-0 p-5 z-10">
                <div
                  class="font-display text-white font-semibold leading-tight"
                  :class="!isMobile && i === 0 ? 'text-[clamp(24px,2.5vw,34px)]' : 'text-[clamp(18px,1.8vw,24px)]'"
                >{{ cell.category }}</div>
                <div class="flex items-center gap-2 text-nova-lime text-[10px] font-glyphic tracking-[0.18em] uppercase mt-1.5 opacity-90">
                  {{ t.home.portfolioCardLink }}
                </div>
              </div>
            </RouterLink>
          </template>
        </div>
        <NButton
          v-if="isMobile"
          variant="ghost"
          icon="arrow-right"
          to="/portfolios"
          block
          class="mt-[22px]"
        >{{ t.home.portfolioSeeAll }}</NButton>
      </NContainer>
    </section>

    <section v-if="site.has('Équipe') && teamMembers.length" id="equipe" class="py-16 tab:py-24 bg-nova-fog scroll-mt-20">
      <NContainer>
        <NSectionHeader
          :eyebrow="t.home.teamEyebrow"
          :title="site.title('Équipe', t.home.teamTitle)"
          align="center"
          :intro="site.body('Équipe', t.home.teamIntro)"
        />

        <TeamOrgChart :members="teamMembers" />
      </NContainer>
    </section>

    <CmsContentSection
      v-for="(s, i) in trailingSections"
      :key="s.id"
      :section="s"
      :alt="i % 2 === 1"
    />

    <ServiceAreaSection />

    <HomeFaqSection />

    <CtaBand />
  </div>
</template>
