<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Review } from '@/lib/api'
import { initialsOf, shortestTurn, MAX_RATING } from '@/lib/reviews'
import NIcon from '@/components/base/NIcon.vue'
import { localeTag, useI18n } from '@/i18n'

// « La boussole des avis »: the authors sit around a compass dial and its
// needle swings to whoever is speaking. The average rating holds the centre.
const props = defineProps<{
  reviews: Review[]
  activeIndex: number
  average: number
  /** The authors fly from the centre to their place once the dial is seen. */
  isRevealed: boolean
}>()
const emit = defineEmits<{ select: [index: number] }>()

const { t } = useI18n()

/** Distance of the authors from the centre, in % of the dial. */
const RING_RADIUS = 41
const FULL_TURN_DEG = 360
const TICK_COUNT = 72
const MAJOR_TICK_EVERY = 9
const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1)

const stepDeg = computed(() => FULL_TURN_DEG / Math.max(props.reviews.length, 1))
const angleOf = (index: number) => index * stepDeg.value

// The needle keeps turning the short way round instead of unwinding a lap.
const needleDeg = ref(angleOf(props.activeIndex))
watch(
  () => props.activeIndex,
  (to, from) => (needleDeg.value += shortestTurn(from, to, props.reviews.length) * stepDeg.value),
)
watch(
  () => props.reviews.length,
  () => (needleDeg.value = angleOf(props.activeIndex)),
)

function seatOf(index: number) {
  const radians = (angleOf(index) * Math.PI) / 180
  const seated = {
    left: `${50 + RING_RADIUS * Math.sin(radians)}%`,
    top: `${50 - RING_RADIUS * Math.cos(radians)}%`,
  }
  return props.isRevealed ? { ...seated, transitionDelay: `${index * 70}ms` } : { left: '50%', top: '50%' }
}

const averageText = computed(() =>
  new Intl.NumberFormat(localeTag(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(props.average),
)
const starsFill = computed(() => `${(props.average / MAX_RATING) * 100}%`)
const isMajorTick = (tick: number) => tick % MAJOR_TICK_EVERY === 0
</script>

<template>
  <div class="review-compass relative aspect-square w-full mx-auto select-none">
    <svg viewBox="0 0 200 200" class="absolute inset-0 w-full h-full" aria-hidden="true">
      <circle cx="100" cy="100" r="82" fill="none" stroke="rgb(255 255 255 / 0.14)" stroke-dasharray="1 5" />
      <circle cx="100" cy="100" r="58" fill="none" stroke="rgb(255 255 255 / 0.08)" />
      <line
        v-for="tick in TICK_COUNT"
        :key="tick"
        x1="100"
        :y1="isMajorTick(tick) ? 3 : 5"
        x2="100"
        y2="9"
        :stroke="isMajorTick(tick) ? 'rgb(12 242 93 / 0.7)' : 'rgb(255 255 255 / 0.22)'"
        stroke-width="0.8"
        :transform="`rotate(${(tick * FULL_TURN_DEG) / TICK_COUNT} 100 100)`"
      />
    </svg>

    <div class="review-compass__needle absolute inset-0" :style="{ '--needle': `${needleDeg}deg` }" aria-hidden="true">
      <span class="review-compass__beam" />
      <span class="review-compass__halo" />
    </div>

    <div
      class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[46%] aspect-square rounded-full grid place-items-center text-center bg-nova-navy-900 border border-white/10 shadow-[0_0_0_10px_rgb(2_44_61/0.6),0_24px_60px_rgb(0_0_0/0.35)] z-[2]"
    >
      <div>
        <div class="font-display font-semibold text-white text-[clamp(38px,7vw,58px)] leading-none tracking-tight">
          {{ averageText }}
        </div>
        <div class="relative inline-flex mt-2" role="img" :aria-label="t.reviews.starsLabel(average)">
          <span class="flex gap-0.5 text-white/20">
            <NIcon v-for="star in STARS" :key="star" name="star" :size="15" class="fill-current" />
          </span>
          <span class="review-compass__stars absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden text-nova-lime" :style="{ width: starsFill }">
            <NIcon v-for="star in STARS" :key="star" name="star" :size="15" class="fill-current" />
          </span>
        </div>
        <div class="font-glyphic text-[9.5px] tracking-[0.16em] uppercase text-fg-on-dark-3 mt-2 px-3 leading-snug">
          {{ t.reviews.averageLabel(reviews.length) }}
        </div>
      </div>
    </div>

    <button
      v-for="(review, index) in reviews"
      :key="review.id"
      type="button"
      class="review-compass__author absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center w-11 h-11 tab:w-[52px] tab:h-[52px] rounded-full border cursor-pointer font-display font-semibold text-[14px] tab:text-[16px] z-[3]"
      :class="[index === activeIndex ? 'is-active' : '', isRevealed ? 'is-seated' : '']"
      :style="seatOf(index)"
      :aria-label="t.reviews.showReviewOf(review.author_name)"
      :aria-current="index === activeIndex ? 'true' : undefined"
      @click="emit('select', index)"
    >
      {{ initialsOf(review.author_name) }}
    </button>
  </div>
</template>

<style scoped>
.review-compass__needle {
  transform: rotate(var(--needle));
  transition: transform 1100ms cubic-bezier(0.34, 1.32, 0.5, 1);
}
/* A beam from the centre to the speaking author, fading toward the centre. */
.review-compass__beam {
  position: absolute;
  left: 50%;
  bottom: 50%;
  width: 2px;
  height: 41%;
  transform: translateX(-50%);
  background: linear-gradient(to top, transparent 20%, var(--color-nova-lime));
  border-radius: 2px;
  box-shadow: 0 0 12px rgb(12 242 93 / 0.6);
}
.review-compass__halo {
  position: absolute;
  left: 50%;
  top: 9%;
  width: 22%;
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  border-radius: 9999px;
  background: radial-gradient(circle, rgb(12 242 93 / 0.35), transparent 68%);
  animation: halo-pulse 2.4s var(--ease-nova) infinite;
}
@keyframes halo-pulse {
  50% {
    transform: translate(-50%, -50%) scale(1.18);
    opacity: 0.7;
  }
}

.review-compass__author {
  color: var(--color-fg-on-dark-1);
  background: var(--color-nova-navy-700);
  border-color: rgb(255 255 255 / 0.18);
  opacity: 0;
  scale: 0.3;
  transition:
    left 900ms var(--ease-nova-out),
    top 900ms var(--ease-nova-out),
    opacity 600ms var(--ease-nova),
    scale 500ms var(--ease-nova-out),
    background var(--duration-nova) var(--ease-nova),
    color var(--duration-nova) var(--ease-nova),
    box-shadow var(--duration-nova-slow) var(--ease-nova);
}
.review-compass__author.is-seated {
  opacity: 1;
  scale: 1;
}
.review-compass__author:hover {
  border-color: var(--color-nova-lime);
}
.review-compass__author:focus-visible {
  outline: 2px solid var(--color-nova-lime);
  outline-offset: 3px;
}
.review-compass__author.is-active {
  scale: 1.22;
  color: #042b16;
  background: var(--color-nova-lime);
  border-color: var(--color-nova-lime);
  box-shadow: 0 0 0 6px rgb(12 242 93 / 0.18), 0 10px 30px rgb(12 242 93 / 0.35);
}
.review-compass__stars {
  transition: width 1200ms var(--ease-nova-out);
}

@media (prefers-reduced-motion: reduce) {
  .review-compass__needle,
  .review-compass__author,
  .review-compass__stars {
    transition: none;
  }
  .review-compass__halo {
    animation: none;
  }
}
</style>
