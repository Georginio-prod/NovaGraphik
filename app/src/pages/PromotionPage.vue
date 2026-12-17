<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, nextTick, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { usePromotions } from '@/composables/useEditable'
import { animationClass } from '@/lib/promoAnimations'
import type { Promotion } from '@/lib/api'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import NIcon from '@/components/base/NIcon.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import NSkeleton from '@/components/base/NSkeleton.vue'
import PromotionsHero from '@/components/sections/PromotionsHero.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

// Démos affichées tant qu'aucune promotion n'a été publiée depuis le dashboard.
const mk = (
  p: Partial<Promotion> & Pick<Promotion, 'id' | 'title' | 'category' | 'animation'>,
): Promotion => ({
  slug: '', body: '', image: '', link_url: '', featured: 0, qr_target: '', subtitle: '',
  details: '', conditions: '', merchant_name: '', merchant_email: '', valid_until: '',
  codes: [], position: 0, visible: 1, ...p,
})
const FALLBACK_ANIMATIONS = ['rise', 'slide-left', 'zoom', 'slide-right', 'pop', 'flip', 'fade']
const { t, localePath } = useI18n()
const fallback = computed<Promotion[]>(() =>
  t.value.promotions.fallback.map((demo, index) =>
    mk({ ...demo, id: -(index + 1), animation: FALLBACK_ANIMATIONS[index], featured: index === 0 ? 1 : 0, position: index }),
  ),
)

const { items: live, loaded, load } = usePromotions()

function onVisible() {
  if (document.visibilityState === 'visible' && loaded.value) void load()
}

onMounted(async () => {
  await load()
  await nextTick()
  setupReveal()
  document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  document.removeEventListener('visibilitychange', onVisible)
})

// First visit with an empty cache → show shimmer skeletons instead of flashing
// the demo fallback while the real promotions load.
const showSkeleton = computed(() => !loaded.value && !live.value.length)
const all = computed<Promotion[]>(() => (loaded.value && live.value.length ? live.value : fallback.value))
const featured = computed<Promotion>(() => all.value.find((p) => p.featured) ?? all.value[0])
const ordered = computed<Promotion[]>(() => [featured.value, ...all.value.filter((p) => p.id !== featured.value?.id)].filter(Boolean))

// Entrance animations: each card starts hidden (CSS) and plays its predefined
// keyframes the first time it scrolls into view. One-shot — never re-hidden.
const root = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null
function setupReveal() {
  const els = root.value?.querySelectorAll<HTMLElement>('[data-anim]')
  if (!els) return
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'))
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in')
          observer?.unobserve(e.target)
        }
      }
    },
    { threshold: 0.15 },
  )
  els.forEach((el) => observer!.observe(el))
}
</script>

<template>
  <div ref="root">
    <PromotionsHero
      :eyebrow="t.promotions.eyebrow"
      :title="t.promotions.title"
      :accent="t.promotions.accent"
      :intro="t.promotions.intro"
      :promotions="all"
      :featured="featured"
    />

    <section class="py-14 tab:py-20 bg-nova-paper">
      <NContainer>
        <NSectionHeader :eyebrow="t.promotions.allEyebrow" :title="t.promotions.allTitle" />

        <!-- Skeleton (premier chargement, cache vide) -->
        <div v-if="showSkeleton" class="promo-grid mt-10">
          <div v-for="i in 3" :key="i" class="bg-nova-surface border border-line rounded-xl overflow-hidden">
            <NSkeleton height="320px" radius="rounded-none" />
            <div class="p-5 flex flex-col gap-2">
              <NSkeleton width="80px" height="11px" />
              <NSkeleton width="80%" height="22px" />
            </div>
          </div>
        </div>

        <!-- Toutes les publications, la promo vedette en premier -->
        <div v-else class="promo-grid mt-10">
          <component
            :is="p.slug ? RouterLink : 'div'"
            v-for="(p, index) in ordered"
            :key="p.id"
            :to="p.slug ? localePath(`/promotions/${p.slug}`) : undefined"
            data-anim
            :class="[
              animationClass(p.animation),
              'group flex flex-col no-underline bg-nova-surface border border-line rounded-xl overflow-hidden shadow-nova-sm transition-[box-shadow,translate] duration-nova ease-nova hover:shadow-nova-lg motion-safe:hover:-translate-y-1',
            ]"
          >
            <div class="relative overflow-hidden">
              <NPlaceholder :idx="index" ratio="4 / 5" radius="rounded-none" :src="p.image || undefined" />
              <span
                v-if="p.id === featured?.id"
                class="absolute left-4 top-4 rounded-full bg-nova-lime text-[#042b16] font-glyphic text-[10.5px] font-bold tracking-[0.18em] uppercase px-3 py-1.5"
              >{{ t.promotions.featured }}</span>
            </div>
            <div class="flex flex-col gap-2 p-5 flex-1">
              <NEyebrow class="text-[10px]">{{ p.category }}</NEyebrow>
              <h3 class="font-display text-[22px] font-semibold leading-tight text-fg-1 m-0 transition-colors duration-nova group-hover:text-nova-teal">
                {{ p.title }}
              </h3>
              <p v-if="p.body" class="text-[14px] leading-relaxed text-fg-3 m-0 line-clamp-2">{{ p.body }}</p>
              <span v-if="p.slug" class="mt-auto pt-2 inline-flex items-center gap-2 text-nova-teal font-semibold text-[14px]">
                {{ t.promotions.seePromotion }} <NIcon name="arrow-right" :size="16" />
              </span>
            </div>
          </component>
        </div>
      </NContainer>
    </section>

    <CtaBand />
  </div>
</template>

<style scoped>
/* One card a row on phones, then as many 300px columns as fit, centred when
   there are only a few publications. */
.promo-grid {
  display: grid;
  gap: 24px;
  grid-template-columns: 1fr;
}
@media (min-width: 760px) {
  .promo-grid {
    grid-template-columns: repeat(auto-fit, minmax(260px, 340px));
    justify-content: center;
  }
}
</style>
