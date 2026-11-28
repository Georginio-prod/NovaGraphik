<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { usePortfolio } from '@/composables/usePortfolio'
import NContainer from '@/components/base/NContainer.vue'
import NPill from '@/components/base/NPill.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import NCropFrame from '@/components/base/NCropFrame.vue'
import { coverTransitionName } from '@/lib/portfolio'
import NSkeleton from '@/components/base/NSkeleton.vue'
import PageBanner from '@/components/sections/PageBanner.vue'
import CtaBand from '@/components/sections/CtaBand.vue'

const { items, categories, loaded, load } = usePortfolio()
const showSkeleton = computed(() => !loaded.value && !items.value.length)
const route = useRoute()
const router = useRouter()
onMounted(load)

// `cat` is kept in sync with the ?cat=… URL query so deep links from the
// home teaser ("Voir plusieurs réalisations") preselect the right filter.
function readCatFromUrl(): string {
  const q = route.query.cat
  return typeof q === 'string' && q ? q : 'Tout'
}
const cat = ref(readCatFromUrl())
watch(() => route.query.cat, () => { cat.value = readCatFromUrl() })

function setCat(c: string) {
  cat.value = c
  router.replace({ query: { ...route.query, cat: c === 'Tout' ? undefined : c } })
}

const cats = computed(() => ['Tout', ...categories.value])
const filtered = computed(() => (cat.value === 'Tout' ? items.value : items.value.filter((i) => i.category === cat.value)))
</script>

<template>
  <div>
    <PageBanner
      eyebrow="Portfolios Graphik"
      title="Plongez dans nos projets"
      intro="Laissez-vous inspirer par notre univers créatif — chaque réalisation raconte une histoire de marque."
    />
    <section class="py-10 tab:py-14 pb-16 tab:pb-24 bg-nova-paper">
      <NContainer>
        <div v-if="cats.length > 1" class="flex gap-2.5 flex-wrap mb-9">
          <NPill
            v-for="c in cats"
            :key="c"
            :active="cat === c && c !== 'Tout'"
            :accent="cat === c && c === 'Tout'"
            @click="setCat(c)"
          >{{ c }}</NPill>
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

        <div v-else-if="filtered.length" class="grid gap-x-14 gap-y-16 grid-cols-1 tab:grid-cols-2 desk:grid-cols-3 px-7 tab:px-0">
          <RouterLink
            v-for="(it, i) in filtered"
            :key="it.id"
            :to="`/portfolio/${it.slug}`"
            v-reveal="(i % 3) * 70"
            class="group flex flex-col gap-8 no-underline"
          >
            <NCropFrame>
              <div :style="{ viewTransitionName: coverTransitionName(it.slug) }">
                <NPlaceholder :idx="i" :height="260" radius="rounded-none" :src="it.cover_image || undefined" />
              </div>
            </NCropFrame>
            <span class="flex flex-col gap-0.5">
              <span class="font-semibold text-[16px] text-fg-1 group-hover:text-nova-teal transition-colors duration-nova">{{ it.title }}</span>
              <span class="font-display italic text-[19px] text-fg-2">{{ it.client || it.category }}</span>
            </span>
          </RouterLink>
        </div>
        <p v-else class="text-fg-3">Aucune réalisation pour le moment.</p>
      </NContainer>
    </section>
    <CtaBand />
  </div>
</template>
