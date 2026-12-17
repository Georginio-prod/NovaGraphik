<script setup lang="ts">
import { computed, useId } from 'vue'
import { RouterLink } from 'vue-router'
import type { Promotion } from '@/lib/api'
import { useAutoCycle } from '@/composables/useAutoCycle'
import { novaGrad } from '@/lib/gradients'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// The promotions on display: the current one hangs like a pinned flyer under a
// turning "featured" sticker, and the visitor browses them from the left column
// (counter, arrows, thumbnails). They also change on their own, the featured
// one first; a promotion picked by hand stays a full interval.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  promotions: Promotion[]
  featured?: Promotion
}>()

const CYCLE_MS = 6000

const { t, localePath } = useI18n()

const ordered = computed(() => {
  const { featured, promotions } = props
  return featured ? [featured, ...promotions.filter(({ id }) => id !== featured.id)] : promotions
})
const { activeIndex, goTo, isAutoplaying } = useAutoCycle(() => ordered.value.length, CYCLE_MS)
const current = computed<Promotion | undefined>(() => ordered.value[activeIndex.value])
const currentLink = computed(() => current.value?.slug && localePath(`/promotions/${current.value.slug}`))
const browsable = computed(() => ordered.value.length > 1)

const twoDigits = (value: number) => String(value).padStart(2, '0')
const counter = computed(() => `${twoDigits(activeIndex.value + 1)} / ${twoDigits(ordered.value.length)}`)

const stickerPathId = `promo-sticker-${useId()}`
// Twice round the sticker's circle.
const stickerText = computed(() => `${t.value.promotions.featured} · `.repeat(2))
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="sarcelle-profonde">
    <template #backdrop>
      <div class="absolute -left-40 -top-40 w-[520px] h-[520px] rounded-full bg-nova-lime/10 blur-[120px]" />
      <div class="absolute right-[4%] top-[18%] w-[440px] h-[440px] rounded-full bg-nova-navy/60 blur-[110px]" />
    </template>

    <template v-if="current" #actions>
      <div class="w-full max-w-[520px] flex flex-col gap-4 mt-2">
        <div class="flex items-center gap-4">
          <span class="font-glyphic text-[12px] font-semibold tracking-[0.2em] text-nova-lime tabular-nums">{{ counter }}</span>
          <span class="h-px flex-1 bg-white/20" aria-hidden="true" />
          <div v-if="browsable" class="flex gap-2">
            <button
              type="button"
              class="promo-nav__arrow"
              :aria-label="t.promotions.previous"
              @click="goTo(activeIndex - 1)"
            ><NIcon name="arrow-left" :size="18" /></button>
            <button
              type="button"
              class="promo-nav__arrow"
              :aria-label="t.promotions.next"
              @click="goTo(activeIndex + 1)"
            ><NIcon name="arrow-right" :size="18" /></button>
          </div>
        </div>

        <Transition name="promo-copy" mode="out-in">
          <div :key="current.id" class="min-h-[92px]">
            <span class="font-glyphic text-[11px] font-semibold tracking-[0.2em] uppercase text-white/60">{{ current.category }}</span>
            <p class="font-display text-[26px] tab:text-[30px] font-semibold leading-tight text-white m-0 mt-1">{{ current.title }}</p>
            <p v-if="current.body" class="text-[14.5px] leading-relaxed text-fg-on-dark-2 m-0 mt-2 line-clamp-2">{{ current.body }}</p>
          </div>
        </Transition>

        <ul v-if="browsable" class="list-none m-0 p-0 flex flex-wrap gap-2.5" :aria-label="t.promotions.browse">
          <li v-for="(promo, index) in ordered" :key="promo.id">
            <button
              type="button"
              class="promo-nav__thumb"
              :class="{ 'is-active': index === activeIndex }"
              :aria-label="promo.title"
              :aria-current="index === activeIndex || undefined"
              @click="goTo(index)"
            >
              <img v-if="promo.image" :src="promo.image" alt="" loading="lazy" decoding="async" />
              <span v-else class="promo-nav__swatch" :style="{ background: novaGrad(index) }">{{ promo.title.charAt(0) }}</span>
              <span
                v-if="index === activeIndex && isAutoplaying"
                :key="activeIndex"
                class="promo-nav__progress"
                :style="{ animationDuration: `${CYCLE_MS}ms` }"
                aria-hidden="true"
              />
            </button>
          </li>
        </ul>
      </div>
    </template>

    <div v-if="current" class="relative mx-auto w-[min(80%,290px)] tab:w-[340px] pt-6">
      <span class="absolute left-1/2 top-3 -translate-x-1/2 z-20 w-4 h-4 rounded-full bg-nova-lime shadow-nova-lime" aria-hidden="true" />
      <component
        :is="currentLink ? RouterLink : 'div'"
        :to="currentLink || undefined"
        class="promo-flyer group block relative no-underline"
      >
        <div class="relative aspect-[4/5] rounded-lg overflow-hidden bg-gradient-to-br from-nova-navy to-nova-teal shadow-[0_40px_80px_rgba(0,0,0,0.4)]">
          <Transition name="promo-swap">
            <div :key="current.id" class="absolute inset-0">
              <img
                v-if="current.image"
                :src="current.image"
                :alt="current.title"
                class="absolute inset-0 w-full h-full object-cover transition-transform duration-nova-slow ease-nova group-hover:scale-105"
                decoding="async"
              />
              <div v-else class="absolute inset-0 p-7 flex flex-col justify-end gap-2" :style="{ background: novaGrad(activeIndex) }">
                <span class="font-glyphic text-[11px] tracking-[0.2em] uppercase text-nova-lime">{{ current.category }}</span>
                <span class="font-display text-[34px] font-semibold leading-none text-white">{{ current.title }}</span>
              </div>
            </div>
          </Transition>
        </div>
        <span
          class="mt-4 inline-flex items-center gap-2 text-[14px] font-semibold text-white/85 transition-colors duration-nova group-hover:text-nova-lime"
        >
          {{ t.promotions.seePromotion }} <NIcon name="arrow-right" :size="16" />
        </span>
      </component>

      <svg class="promo-sticker absolute -right-8 top-0 z-10 w-[118px] h-[118px]" viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <path :id="stickerPathId" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
        </defs>
        <circle cx="60" cy="60" r="58" fill="#0cf25d" />
        <g class="promo-sticker__text">
          <text class="font-glyphic" font-size="11.5" font-weight="700" letter-spacing="2.6" fill="#042b16">
            <textPath :href="`#${stickerPathId}`">{{ stickerText.toLocaleUpperCase() }}</textPath>
          </text>
        </g>
        <text x="60" y="71" text-anchor="middle" class="font-display" font-size="34" font-weight="700" fill="#042b16">%</text>
      </svg>
    </div>
  </PageHero>
</template>

<style scoped>
.promo-flyer {
  transform-origin: 50% 0;
  animation: promo-swing 6s ease-in-out infinite;
}
.promo-sticker__text {
  transform-origin: 60px 60px;
  animation: promo-spin 14s linear infinite;
}

.promo-nav__arrow {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #fff;
  background: transparent;
  cursor: pointer;
  transition:
    background-color 200ms var(--ease-nova),
    border-color 200ms var(--ease-nova),
    color 200ms var(--ease-nova);
}
.promo-nav__arrow:hover {
  background: var(--color-nova-lime);
  border-color: var(--color-nova-lime);
  color: #042b16;
}

.promo-nav__thumb {
  position: relative;
  display: block;
  width: 56px;
  height: 56px;
  padding: 0;
  border-radius: 12px;
  overflow: hidden;
  border: 0;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.08);
  opacity: 0.55;
  outline: 2px solid transparent;
  outline-offset: 2px;
  transition:
    opacity 200ms var(--ease-nova),
    outline-color 200ms var(--ease-nova);
}
.promo-nav__thumb:hover {
  opacity: 0.9;
}
.promo-nav__thumb.is-active {
  opacity: 1;
  outline-color: var(--color-nova-lime);
}
.promo-nav__thumb img,
.promo-nav__swatch {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.promo-nav__swatch {
  display: grid;
  place-items: center;
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 600;
  color: #fff;
}
/* Time left before the next promotion. */
.promo-nav__progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  width: 100%;
  background: var(--color-nova-lime);
  transform-origin: left;
  animation: promo-progress linear forwards;
}

.promo-copy-enter-active,
.promo-copy-leave-active {
  transition:
    opacity 220ms var(--ease-nova),
    translate 220ms var(--ease-nova-out);
}
.promo-copy-enter-from {
  opacity: 0;
  translate: 0 8px;
}
.promo-copy-leave-to {
  opacity: 0;
  translate: 0 -6px;
}

.promo-swap-enter-active,
.promo-swap-leave-active {
  transition: opacity 450ms var(--ease-nova);
}
.promo-swap-enter-from,
.promo-swap-leave-to {
  opacity: 0;
}

@keyframes promo-swing {
  0%,
  100% {
    transform: rotate(-3deg);
  }
  50% {
    transform: rotate(2.5deg);
  }
}
@keyframes promo-spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes promo-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .promo-flyer,
  .promo-sticker__text {
    animation: none;
  }
}
</style>
