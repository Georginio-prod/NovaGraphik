<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Review } from '@/lib/api'
import { MAX_RATING } from '@/lib/reviews'
import NIcon from '@/components/base/NIcon.vue'
import { localeTag, useI18n } from '@/i18n'

// The review being read: its words rise one after another, then a lime line
// runs out the time left before the next one (it pauses while hovered).
const props = defineProps<{
  review: Review
  index: number
  count: number
  /** Turns to the next review when the time line is full. */
  autoplay: boolean
  isPaused: boolean
}>()
const emit = defineEmits<{ previous: []; next: [] }>()

const { t } = useI18n()

const READING_MS = 8000
const WORD_STAGGER_MS = 24
const LAST_WORD_DELAY_MS = 900
const LONG_MESSAGE_LENGTH = 240
const SWIPE_MIN_PX = 48
const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1)

const words = computed(() => props.review.message.split(/\s+/).filter(Boolean))
const wordDelay = (index: number) => `${Math.min(index * WORD_STAGGER_MS, LAST_WORD_DELAY_MS)}ms`
const isLongMessage = computed(() => props.review.message.length > LONG_MESSAGE_LENGTH)
const counter = computed(() => `${pad(props.index + 1)} / ${pad(props.count)}`)
const publishedOn = computed(() =>
  new Intl.DateTimeFormat(localeTag(), { month: 'long', year: 'numeric' }).format(new Date(props.review.created_at)),
)

function pad(value: number) {
  return String(value).padStart(2, '0')
}

// A swipe on touch screens turns the page like the arrows.
const swipeStartX = ref<number | null>(null)
function startSwipe(event: PointerEvent) {
  if (event.pointerType === 'touch') swipeStartX.value = event.clientX
}
function endSwipe(event: PointerEvent) {
  if (swipeStartX.value === null) return
  const distance = event.clientX - swipeStartX.value
  swipeStartX.value = null
  if (Math.abs(distance) < SWIPE_MIN_PX) return
  if (distance < 0) emit('next')
  else emit('previous')
}
</script>

<template>
  <div
    class="review-spotlight relative flex flex-col h-full rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-sm p-6 tab:p-9 touch-pan-y"
    @pointerdown="startSwipe"
    @pointerup="endSwipe"
    @pointercancel="swipeStartX = null"
  >
    <NIcon name="quote" :size="44" :stroke-width="1.25" class="text-nova-lime/80 -ml-1" />

    <div class="flex-1 flex flex-col" :aria-live="autoplay && !isPaused ? 'off' : 'polite'">
      <Transition name="review-swap" mode="out-in">
        <figure :key="review.id" class="flex-1 flex flex-col m-0 mt-4">
          <div class="flex gap-1 text-nova-lime" role="img" :aria-label="t.reviews.starsLabel(review.rating)">
            <NIcon
              v-for="star in STARS"
              :key="star"
              name="star"
              :size="18"
              class="review-spotlight__star"
              :class="star <= review.rating ? 'fill-current' : 'text-white/20'"
              :style="{ animationDelay: `${star * 80}ms` }"
            />
          </div>

          <blockquote
            class="flex-1 m-0 mt-5 font-display text-white leading-snug tracking-tight"
            :class="isLongMessage ? 'text-[17px] tab:text-[19px]' : 'text-[22px] tab:text-[28px]'"
          >
            <template v-for="(word, wordIndex) in words" :key="wordIndex">
              <span class="review-spotlight__word" :style="{ animationDelay: wordDelay(wordIndex) }">{{ word }}</span>
              {{ ' ' }}
            </template>
          </blockquote>

          <figcaption class="flex items-center gap-3.5 mt-7">
            <span class="h-px w-8 bg-nova-lime" />
            <span>
              <span class="block font-semibold text-white text-[15px]">{{ review.author_name }}</span>
              <span class="block text-[13px] text-fg-on-dark-3">
                <template v-if="review.author_role">{{ review.author_role }} · </template>{{ publishedOn }}
              </span>
            </span>
          </figcaption>
        </figure>
      </Transition>
    </div>

    <div class="flex items-center gap-4 mt-8">
      <span class="font-glyphic text-[11px] tracking-[0.18em] text-fg-on-dark-3 tabular-nums">{{ counter }}</span>
      <span class="relative flex-1 h-[2px] rounded-full bg-white/10 overflow-hidden">
        <span
          v-if="autoplay"
          :key="review.id"
          class="review-spotlight__timer absolute inset-y-0 left-0 w-full bg-nova-lime origin-left"
          :style="{ animationDuration: `${READING_MS}ms`, animationPlayState: isPaused ? 'paused' : 'running' }"
          @animationend="emit('next')"
        />
      </span>
      <div v-if="count > 1" class="flex gap-2">
        <button
          type="button"
          class="review-spotlight__arrow"
          :aria-label="t.reviews.previous"
          @click="emit('previous')"
        >
          <NIcon name="arrow-left" :size="17" />
        </button>
        <button type="button" class="review-spotlight__arrow" :aria-label="t.reviews.next" @click="emit('next')">
          <NIcon name="arrow-right" :size="17" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.review-spotlight__word {
  display: inline-block;
  animation: word-rise 700ms var(--ease-nova-out) both;
}
@keyframes word-rise {
  from {
    opacity: 0;
    transform: translateY(0.6em);
    filter: blur(6px);
  }
}

.review-spotlight__star {
  animation: star-pop 520ms var(--ease-nova-out) both;
}
@keyframes star-pop {
  from {
    opacity: 0;
    transform: scale(0.2) rotate(-40deg);
  }
}

.review-spotlight__timer {
  animation-name: timer-run;
  animation-timing-function: linear;
  animation-fill-mode: both;
}
@keyframes timer-run {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

.review-spotlight__arrow {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  border: 1px solid rgb(255 255 255 / 0.2);
  background: transparent;
  color: white;
  cursor: pointer;
  transition:
    background var(--duration-nova) var(--ease-nova),
    border-color var(--duration-nova) var(--ease-nova),
    color var(--duration-nova) var(--ease-nova);
}
.review-spotlight__arrow:hover {
  background: var(--color-nova-lime);
  border-color: var(--color-nova-lime);
  color: #042b16;
}
.review-spotlight__arrow:focus-visible {
  outline: 2px solid var(--color-nova-lime);
  outline-offset: 2px;
}

.review-swap-leave-active {
  transition:
    opacity 260ms var(--ease-nova),
    transform 260ms var(--ease-nova),
    filter 260ms var(--ease-nova);
}
.review-swap-leave-to {
  opacity: 0;
  transform: translateY(-14px);
  filter: blur(6px);
}

@media (prefers-reduced-motion: reduce) {
  .review-spotlight__word,
  .review-spotlight__star {
    animation: none;
  }
  .review-swap-leave-active {
    transition: none;
  }
}
</style>
