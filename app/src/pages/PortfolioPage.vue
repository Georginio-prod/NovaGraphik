<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { usePortfolio } from '@/composables/usePortfolio'
import { buildShowcaseSlides } from '@/lib/hero'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NPill from '@/components/base/NPill.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSkeleton from '@/components/base/NSkeleton.vue'
import PortfolioShowcaseHero from '@/components/sections/PortfolioShowcaseHero.vue'
import TeamPortfolios from '@/components/sections/TeamPortfolios.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

const { items, portfolios, categories, loaded, load } = usePortfolio()
const showSkeleton = computed(() => !loaded.value && !items.value.length)
const route = useRoute()
const router = useRouter()
const { t, localePath } = useI18n()
onMounted(load)

// The "all categories" filter. `cat` is kept in sync with the ?cat=… URL query
// so deep links from the home teaser preselect the right filter.
const ALL = ''
function readCatFromUrl(): string {
  const q = route.query.cat
  return typeof q === 'string' ? q : ALL
}
const requestedCat = ref(readCatFromUrl())
watch(() => route.query.cat, () => { requestedCat.value = readCatFromUrl() })
// A category of the other language (after switching) shows every project.
const cat = computed(() => (categories.value.includes(requestedCat.value) ? requestedCat.value : ALL))

function setCat(c: string) {
  requestedCat.value = c
  router.replace({ query: { ...route.query, cat: c === ALL ? undefined : c } })
}

const cats = computed(() => [ALL, ...categories.value])
const filtered = computed(() => (cat.value === ALL ? items.value : items.value.filter((i) => i.category === cat.value)))

const MAX_SHOWCASE_SLIDES = 6
const GRID_ID = 'realisations'
const showcaseSlides = computed(() => buildShowcaseSlides(items.value, MAX_SHOWCASE_SLIDES))
</script>

<template>
  <div>
    <PortfolioShowcaseHero
      :eyebrow="t.portfolio.eyebrow"
      :title="t.portfolio.title"
      :intro="t.portfolio.intro"
      :slides="showcaseSlides"
      :grid-anchor="`#${GRID_ID}`"
    />
    <section :id="GRID_ID" class="py-10 tab:py-14 pb-16 tab:pb-24 bg-nova-paper scroll-mt-[var(--nav-h)]">
      <NContainer>
        <div v-if="cats.length > 1" class="flex gap-2.5 flex-wrap mb-9">
          <NPill
            v-for="c in cats"
            :key="c"
            :active="cat === c && c !== ALL"
            :accent="cat === c && c === ALL"
            @click="setCat(c)"
          >{{ c || t.portfolio.all }}</NPill>
        </div>

        <!-- Skeleton (premier chargement, cache vide) -->
        <div v-if="showSkeleton" class="grid gap-[22px] grid-cols-1 tab:grid-cols-2 desk:grid-cols-3">
          <div v-for="i in 6" :key="i" class="bg-nova-surface border border-line rounded-lg overflow-hidden shadow-nova-sm">
            <NSkeleton height="230px" radius="rounded-none" />
            <div class="px-[18px] py-4 flex flex-col gap-2">
              <NSkeleton width="80px" height="11px" />
              <NSkeleton width="75%" height="22px" />
            </div>
          </div>
        </div>

        <div v-else-if="filtered.length" class="grid gap-[22px] grid-cols-1 tab:grid-cols-2 desk:grid-cols-3">
          <RouterLink
            v-for="(it, i) in filtered"
            :key="it.id"
            :to="localePath(`/portfolio/${it.slug}`)"
            v-reveal="(i % 3) * 70"
            class="group rounded-lg overflow-hidden cursor-pointer shadow-nova-sm transition-all duration-nova ease-nova bg-nova-surface border border-line hover:shadow-nova-lg hover:-translate-y-1 no-underline block"
          >
            <div class="relative overflow-hidden">
              <NPlaceholder :idx="i" :height="230" radius="rounded-none" :src="it.cover_image || undefined" />
              <div
                class="absolute inset-0 bg-[rgba(2,44,61,0.55)] grid place-items-center opacity-0 transition-opacity duration-nova group-hover:opacity-100"
              >
                <span class="inline-flex items-center gap-2 text-white font-glyphic text-xs tracking-[0.18em] uppercase">
                  {{ t.common.seeProject }} <NIcon name="arrow-up-right" :size="16" color="#0cf25d" />
                </span>
              </div>
            </div>
            <div class="px-[18px] py-4">
              <NEyebrow class="text-[10px]">{{ it.category }}</NEyebrow>
              <h3 class="font-display text-[21px] font-semibold mt-1.5 mb-0 text-fg-1">{{ it.title }}</h3>
            </div>
          </RouterLink>
        </div>
        <p v-else class="text-fg-3">{{ t.portfolio.empty }}</p>
      </NContainer>
    </section>
    <TeamPortfolios :portfolios="portfolios" />
    <CtaBand />
  </div>
</template>
