<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import type { ShowcaseSlide, ShowcaseTone } from '@/lib/hero'
import { showcaseWordSize, slidePosition, wrapIndex } from '@/lib/hero'
import { type HeroTone, useHeroUnderNav } from '@/composables/useNavSurface'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

// "Éditorial" portfolio hero: one slide per category — the category set as a giant
// Cormorant word behind a floating project visual — and each slide repaints the
// hero with one of the charter tones.
const props = defineProps<{
  eyebrow: string
  title: string
  intro: string
  slides: ShowcaseSlide[]
  /** In-page anchor of the full project grid. */
  gridAnchor: string
}>()

interface TonePalette {
  surface: string
  heading: string
  body: string
  eyebrow: string
  word: string
  outline: string
  idleDot: string
  secondaryButton: 'ghost' | 'ghostDark'
  navTone: HeroTone
}

const DARK_TONE = {
  heading: 'text-white',
  body: 'text-fg-on-dark-2',
  eyebrow: 'text-nova-lime',
  word: 'text-white',
  outline: 'border-white/35 text-white',
  idleDot: 'bg-white/35',
  secondaryButton: 'ghostDark',
  navTone: 'dark',
} as const

const TONE_PALETTES: Record<ShowcaseTone, TonePalette> = {
  marine: { ...DARK_TONE, surface: 'bg-nova-navy' },
  encre: { ...DARK_TONE, surface: 'bg-nova-navy-900' },
  // Lime small caps lack contrast on Sarcelle: the eyebrow turns white there.
  sarcelle: { ...DARK_TONE, surface: 'bg-nova-teal', eyebrow: 'text-white' },
  nuit: { ...DARK_TONE, surface: 'bg-nova-ink' },
  // Papier follows the theme (light paper by day, deep ink in dark mode).
  papier: {
    surface: 'bg-nova-paper',
    heading: 'text-fg-1',
    body: 'text-fg-2',
    eyebrow: 'text-nova-teal dark:text-nova-lime',
    word: 'text-nova-navy dark:text-white',
    outline: 'border-line-strong text-fg-1',
    idleDot: 'bg-nova-mist',
    secondaryButton: 'ghost',
    navTone: 'light',
  },
}

const { t } = useI18n()
const activeIndex = ref(0)
watch(
  () => props.slides.length,
  () => (activeIndex.value = 0),
)

const current = computed<ShowcaseSlide | undefined>(() => props.slides[activeIndex.value])
const palette = computed(() => TONE_PALETTES[current.value?.tone ?? 'marine'])
const hasSeveralSlides = computed(() => props.slides.length > 1)

const twoDigits = (value: number) => String(value).padStart(2, '0')
const position = computed(() => `${twoDigits(activeIndex.value + 1)} / ${twoDigits(props.slides.length)}`)
const eyebrowText = computed(() => (hasSeveralSlides.value ? `${props.eyebrow} · ${position.value}` : props.eyebrow))

function goTo(index: number) {
  activeIndex.value = wrapIndex(index, props.slides.length)
}

const AUTOPLAY_INTERVAL_MS = 5000
const autoplay = useIntervalFn(() => goTo(activeIndex.value + 1), AUTOPLAY_INTERVAL_MS, { immediate: false })

// Any slide change (arrow, dot or autoplay tick) restarts the countdown, so a
// slide picked by hand always stays a full interval before moving on.
watch(
  [hasSeveralSlides, activeIndex],
  () => {
    autoplay.pause()
    if (hasSeveralSlides.value) autoplay.resume()
  },
  { immediate: true },
)

useHeroUnderNav(() => palette.value.navTone)
</script>

<template>
  <section
    class="showcase relative isolate overflow-hidden -mt-[var(--nav-h)] h-[clamp(660px,100svh,900px)] transition-colors duration-[800ms] ease-nova"
    :class="palette.surface"
    :aria-roledescription="t.portfolio.showcaseRole"
    :aria-label="t.portfolio.showcaseLabel"
  >
    <div aria-hidden="true" class="absolute inset-0">
      <span
        v-for="(slide, index) in slides"
        :key="slide.slug"
        class="showcase__word font-display font-semibold"
        :class="[palette.word, `is-${slidePosition(index, activeIndex)}`]"
        :style="{ fontSize: showcaseWordSize(slide.word) }"
      >{{ slide.word }}</span>
    </div>

    <div class="showcase__float absolute inset-0">
      <img
        v-for="(slide, index) in slides"
        :key="slide.slug"
        :src="slide.cover"
        :alt="slide.title"
        class="showcase__visual"
        :class="`is-${slidePosition(index, activeIndex)}`"
        :aria-hidden="index !== activeIndex"
        decoding="async"
      />
    </div>

    <div class="absolute inset-x-0 bottom-0 z-10">
      <div
        class="mx-auto max-w-[1200px] px-5 tab:px-8 pb-8 tab:pb-14 flex flex-col desk:flex-row desk:items-end desk:justify-between gap-6"
      >
        <div class="flex flex-col gap-4 max-w-[460px]">
          <div v-enter="0" class="font-glyphic text-xs font-semibold tracking-[0.22em] uppercase" :class="palette.eyebrow">
            {{ eyebrowText }}
          </div>
          <h1
            v-enter="1"
            class="m-0 font-display font-semibold text-[clamp(38px,5vw,56px)] leading-none tracking-tight transition-colors duration-[800ms]"
            :class="palette.heading"
          >{{ title }}</h1>
          <p v-enter="2" class="hidden tab:block m-0 text-[16px] leading-relaxed" :class="palette.body">{{ intro }}</p>
          <div v-enter="3" class="flex gap-3 flex-wrap">
            <NButton
              v-if="current"
              variant="accent"
              size="lg"
              icon="arrow-up-right"
              :to="`/portfolio/${current.slug}`"
              class="!rounded-full"
            >{{ t.common.seeProject }}</NButton>
            <NButton :variant="palette.secondaryButton" size="lg" :to="gridAnchor" class="!rounded-full">
              {{ t.portfolio.allWork }}
            </NButton>
          </div>
        </div>

        <div v-if="current && hasSeveralSlides" class="flex flex-col gap-3 desk:items-end">
          <div class="hidden desk:block desk:text-right" aria-live="polite">
            <div class="font-display text-[26px] font-semibold leading-tight" :class="palette.heading">{{ current.title }}</div>
            <div class="text-sm mt-1" :class="palette.body">{{ current.category }}</div>
          </div>
          <div class="flex items-center gap-3.5">
            <span class="font-glyphic text-sm tracking-[0.12em]" :class="palette.heading">{{ position }}</span>
            <button
              type="button"
              :aria-label="t.portfolio.previous"
              class="w-[52px] h-[52px] rounded-full border bg-transparent grid place-items-center cursor-pointer transition-colors duration-nova hover:border-nova-lime"
              :class="palette.outline"
              @click="goTo(activeIndex - 1)"
            >
              <NIcon name="arrow-left" :size="20" />
            </button>
            <button
              type="button"
              :aria-label="t.portfolio.next"
              class="w-[52px] h-[52px] rounded-full border-0 bg-nova-lime text-[#042b16] grid place-items-center cursor-pointer transition-transform duration-nova hover:-translate-y-px"
              @click="goTo(activeIndex + 1)"
            >
              <NIcon name="arrow-right" :size="20" />
            </button>
          </div>
          <div class="hidden desk:flex gap-1">
            <button
              v-for="(slide, index) in slides"
              :key="slide.slug"
              type="button"
              class="h-11 px-1 flex items-center bg-transparent border-0 cursor-pointer"
              :aria-label="`${slide.category} : ${slide.title}`"
              :aria-current="index === activeIndex"
              @click="goTo(index)"
            >
              <span
                class="block h-1.5 rounded-full transition-[width] duration-nova-slow"
                :class="index === activeIndex ? 'w-9 bg-nova-lime' : ['w-2.5', palette.idleDot]"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.showcase__word {
  position: absolute;
  inset-inline: 0;
  top: 34%;
  text-align: center;
  white-space: nowrap;
  line-height: 1;
  letter-spacing: -0.01em;
  transition:
    opacity 800ms var(--ease-nova),
    transform 800ms var(--ease-nova),
    color 800ms var(--ease-nova);
}
.showcase__word.is-active {
  opacity: 1;
  transform: translateY(-50%);
}
.showcase__word.is-past {
  opacity: 0;
  transform: translateY(-90%);
}
.showcase__word.is-future {
  opacity: 0;
  transform: translateY(-10%);
}

.showcase__float {
  animation: showcase-float 6s ease-in-out infinite;
}
.showcase__visual {
  position: absolute;
  left: 50%;
  top: 34%;
  width: auto;
  height: auto;
  max-width: 64vw;
  max-height: 34svh;
  border-radius: 8px;
  box-shadow: 0 40px 80px rgba(0, 0, 0, 0.35);
  transition:
    opacity 800ms var(--ease-nova),
    transform 800ms var(--ease-nova);
}
.showcase__visual.is-active {
  opacity: 1;
  transform: translate(-50%, -50%) rotate(-4deg);
}
.showcase__visual.is-past {
  opacity: 0;
  transform: translate(calc(-50% - 160px), -50%) rotate(-14deg) scale(0.9);
}
.showcase__visual.is-future {
  opacity: 0;
  transform: translate(-50%, calc(-50% + 120px)) rotate(10deg) scale(0.9);
}

/* Desktop: the visual sits a little right of centre, clear of the title block. */
@media (min-width: 1040px) {
  .showcase__word {
    top: 42%;
  }
  .showcase__visual {
    left: 54%;
    top: 42%;
    max-width: min(34vw, 440px);
    max-height: min(44svh, 420px);
  }
}

@keyframes showcase-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-14px);
  }
}
</style>
