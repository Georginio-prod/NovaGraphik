<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useIntersectionObserver } from '@vueuse/core'
import { useReviews } from '@/composables/useEditable'
import { averageRating } from '@/lib/reviews'
import { wrapIndex } from '@/lib/hero'
import { prefersReducedMotion } from '@/lib/gsap'
import NContainer from '@/components/base/NContainer.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import ReviewCompass from './ReviewCompass.vue'
import ReviewSpotlight from './ReviewSpotlight.vue'
import ReviewDialog from './ReviewDialog.vue'
import { useI18n } from '@/i18n'

// Client reviews published from /espace-nova/avis, newest first, and the form to
// leave one. Reading pauses while the visitor hovers, focuses or writes.
const RING_SEATS = 12

const { t } = useI18n()
const { items, loaded, load } = useReviews()
onMounted(load)

const reviews = computed(() => items.value.slice(0, RING_SEATS))
const average = computed(() => averageRating(reviews.value))
const activeIndex = ref(0)
const activeReview = computed(() => reviews.value[activeIndex.value])
watch(
  () => reviews.value.length,
  () => (activeIndex.value = 0),
)

function goTo(index: number) {
  activeIndex.value = wrapIndex(index, reviews.value.length)
}

const isFormOpen = ref(false)
const isHovered = ref(false)
const hasFocusInside = ref(false)

const section = ref<HTMLElement | null>(null)
const isInView = ref(false)
const isRevealed = ref(false)
useIntersectionObserver(
  section,
  ([entry]) => {
    isInView.value = entry?.isIntersecting ?? false
    if (isInView.value) isRevealed.value = true
  },
  { threshold: 0.25 },
)

const autoplay = computed(() => reviews.value.length > 1 && !prefersReducedMotion)
const isPaused = computed(() => isFormOpen.value || isHovered.value || hasFocusInside.value || !isInView.value)

function trackFocusLeaving(event: FocusEvent) {
  const stage = event.currentTarget as HTMLElement
  hasFocusInside.value = stage.contains(event.relatedTarget as Node | null)
}
</script>

<template>
  <section
    v-if="loaded || reviews.length"
    id="avis"
    ref="section"
    class="reviews-section relative overflow-hidden bg-nova-navy-900 py-20 tab:py-28 scroll-mt-20"
  >
    <div class="reviews-section__glow absolute -left-[10%] top-[20%] w-[620px] h-[620px] rounded-full bg-nova-teal/35 blur-[140px] pointer-events-none" />
    <div class="absolute -right-[8%] -bottom-[20%] w-[480px] h-[480px] rounded-full bg-nova-lime/10 blur-[140px] pointer-events-none" />
    <img
      src="/assets/compass-mark-white.png"
      alt=""
      class="absolute right-[-120px] top-[-80px] w-[420px] opacity-[0.04] pointer-events-none"
    />

    <NContainer class="relative">
      <div class="flex flex-col tab:flex-row tab:items-end justify-between gap-6 mb-12 tab:mb-16">
        <NSectionHeader on-dark :eyebrow="t.reviews.eyebrow" :title="t.reviews.title" :intro="t.reviews.intro" />
        <NButton v-if="reviews.length" variant="accent" icon="pen-line" class="shrink-0 self-start tab:self-auto" @click="isFormOpen = true">
          {{ t.reviews.leaveReview }}
        </NButton>
      </div>

      <div
        v-if="activeReview"
        class="grid gap-10 desk:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] desk:gap-14 items-center"
        @mouseenter="isHovered = true"
        @mouseleave="isHovered = false"
        @focusin="hasFocusInside = true"
        @focusout="trackFocusLeaving"
      >
        <ReviewCompass
          :reviews="reviews"
          :active-index="activeIndex"
          :average="average"
          :is-revealed="isRevealed"
          class="max-w-[340px] tab:max-w-[440px]"
          @select="goTo"
        />
        <ReviewSpotlight
          :review="activeReview"
          :index="activeIndex"
          :count="reviews.length"
          :autoplay="autoplay"
          :is-paused="isPaused"
          @previous="goTo(activeIndex - 1)"
          @next="goTo(activeIndex + 1)"
        />
      </div>

      <div
        v-else
        v-reveal
        class="relative max-w-[640px] mx-auto text-center rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-6 py-12 tab:px-12"
      >
        <span class="inline-grid place-items-center w-16 h-16 rounded-full bg-nova-lime/15 text-nova-lime mb-5">
          <NIcon name="star" :size="28" class="fill-current" />
        </span>
        <h3 class="font-display font-semibold text-white text-[26px] m-0">{{ t.reviews.emptyTitle }}</h3>
        <p class="text-fg-on-dark-2 text-[15.5px] leading-relaxed mt-3 mb-7">{{ t.reviews.emptyText }}</p>
        <NButton variant="accent" icon="pen-line" @click="isFormOpen = true">{{ t.reviews.leaveReview }}</NButton>
      </div>
    </NContainer>

    <ReviewDialog v-model:open="isFormOpen" />
  </section>
</template>

<style scoped>
.reviews-section__glow {
  animation: glow-drift 14s var(--ease-nova) infinite alternate;
}
@keyframes glow-drift {
  to {
    transform: translate(18%, -12%) scale(1.15);
  }
}
@media (prefers-reduced-motion: reduce) {
  .reviews-section__glow {
    animation: none;
  }
}
</style>
