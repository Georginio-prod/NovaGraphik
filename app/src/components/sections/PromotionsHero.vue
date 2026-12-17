<script setup lang="ts">
import { computed, useId } from 'vue'
import { RouterLink } from 'vue-router'
import type { Promotion } from '@/lib/api'
import { fillRibbon } from '@/lib/pageHeroes'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Rubans promo": the featured publication hangs like a pinned flyer, swinging
// gently under a turning "featured" sticker, while two ribbons of every
// promotion title cross the bottom of the hero in opposite directions.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  promotions: Promotion[]
  featured?: Promotion
}>()

// Enough words for one copy of the ribbon to outrun the widest screens.
const RIBBON_MIN_WORDS = 10

const { t, localePath } = useI18n()
const ribbonWords = computed(() =>
  fillRibbon(
    props.promotions.flatMap(({ title, category }) => [title, category]),
    RIBBON_MIN_WORDS,
  ),
)
const stickerPathId = `promo-sticker-${useId()}`
// Twice round the sticker's circle.
const stickerText = computed(() => `${t.value.promotions.featured} · `.repeat(2))
const featuredLink = computed(() => props.featured?.slug && localePath(`/promotions/${props.featured.slug}`))
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="sarcelle-profonde">
    <template #backdrop>
      <div class="absolute -left-40 -top-40 w-[520px] h-[520px] rounded-full bg-nova-lime/10 blur-[120px]" />
      <div class="absolute right-[4%] top-[18%] w-[440px] h-[440px] rounded-full bg-nova-navy/60 blur-[110px]" />
    </template>

    <div v-if="featured" class="relative mx-auto w-[min(80%,290px)] tab:w-[340px] pt-6">
      <span class="absolute left-1/2 top-3 -translate-x-1/2 z-20 w-4 h-4 rounded-full bg-nova-lime shadow-nova-lime" aria-hidden="true" />
      <component
        :is="featuredLink ? RouterLink : 'div'"
        :to="featuredLink || undefined"
        class="promo-flyer group block relative no-underline"
      >
        <div class="relative aspect-[4/5] rounded-lg overflow-hidden bg-gradient-to-br from-nova-navy to-nova-teal shadow-[0_40px_80px_rgba(0,0,0,0.4)]">
          <img
            v-if="featured.image"
            :src="featured.image"
            :alt="featured.title"
            class="absolute inset-0 w-full h-full object-cover transition-transform duration-nova-slow ease-nova group-hover:scale-105"
            decoding="async"
          />
          <div v-else class="absolute inset-0 p-7 flex flex-col justify-end gap-2">
            <span class="font-glyphic text-[11px] tracking-[0.2em] uppercase text-nova-lime">{{ featured.category }}</span>
            <span class="font-display text-[34px] font-semibold leading-none text-white">{{ featured.title }}</span>
          </div>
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

    <template v-if="ribbonWords.length" #band>
      <div aria-hidden="true" class="relative h-[150px] tab:h-[180px] overflow-hidden">
        <div class="promo-ribbon promo-ribbon--lime">
          <div class="promo-ribbon__track">
            <template v-for="copy in 2" :key="copy">
              <span v-for="(word, index) in ribbonWords" :key="`${copy}-${index}`" class="promo-ribbon__word">
                {{ word }}<i class="promo-ribbon__star" />
              </span>
            </template>
          </div>
        </div>
        <div class="promo-ribbon promo-ribbon--ink">
          <div class="promo-ribbon__track promo-ribbon__track--reverse">
            <template v-for="copy in 2" :key="copy">
              <span v-for="(word, index) in ribbonWords" :key="`${copy}-${index}`" class="promo-ribbon__word">
                {{ word }}<i class="promo-ribbon__star" />
              </span>
            </template>
          </div>
        </div>
      </div>
    </template>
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

.promo-ribbon {
  position: absolute;
  left: -5%;
  width: 110%;
  padding-block: 14px;
  overflow: hidden;
}
.promo-ribbon--lime {
  top: 22%;
  transform: rotate(-4deg);
  background: var(--color-nova-lime);
  color: #042b16;
  z-index: 1;
}
.promo-ribbon--ink {
  top: 40%;
  transform: rotate(3deg);
  background: var(--color-nova-navy-900);
  color: #fff;
  border-block: 1px solid rgba(255, 255, 255, 0.12);
}
.promo-ribbon__track {
  display: flex;
  width: max-content;
  animation: promo-marquee 48s linear infinite;
}
.promo-ribbon__track--reverse {
  animation-direction: reverse;
}
.promo-ribbon__word {
  display: inline-flex;
  align-items: center;
  gap: 28px;
  padding-right: 28px;
  font-family: var(--font-glyphic);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  white-space: nowrap;
}
.promo-ribbon__star {
  width: 8px;
  height: 8px;
  background: currentColor;
  transform: rotate(45deg);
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
/* The track holds two copies: sliding one copy's width loops seamlessly. */
@keyframes promo-marquee {
  to {
    transform: translateX(-50%);
  }
}
</style>
