<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useIntervalFn } from '@vueuse/core'
import { prefersReducedMotion } from '@/lib/gsap'
import { splitAccent, wrapIndex } from '@/lib/hero'
import { useHeroUnderNav } from '@/composables/useNavSurface'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import PartnerLogoBand from './PartnerLogoBand.vue'
import { useI18n } from '@/i18n'

// "Vitrine vivante" home hero: our portfolio covers cross-fade slowly (Ken Burns)
// behind a centred title, under the see-through navbar pill. The partners'
// logos scroll along the bottom of the hero, across its whole width.
const props = defineProps<{
  eyebrow: string
  title: string
  /** Word of the title set in lime italic. */
  accent: string
  subtitle: string
  /** Image URLs shown one after the other behind the title. */
  backdrops: string[]
}>()

const BACKDROP_INTERVAL_MS = 5500

const { t, localePath } = useI18n()
const titleParts = computed(() => splitAccent(props.title, props.accent))

const activeBackdrop = ref(0)
useIntervalFn(
  () => (activeBackdrop.value = wrapIndex(activeBackdrop.value + 1, props.backdrops.length)),
  BACKDROP_INTERVAL_MS,
  { immediate: !prefersReducedMotion },
)

useHeroUnderNav(() => 'dark')
</script>

<template>
  <section
    class="relative isolate overflow-hidden bg-nova-navy-900 -mt-[var(--nav-h)] min-h-[max(640px,min(100svh,940px))] flex flex-col"
  >
    <div aria-hidden="true" class="absolute inset-0 -z-10">
      <img
        v-for="(src, index) in backdrops"
        :key="src"
        :src="src"
        alt=""
        class="home-hero__backdrop"
        :class="{ 'is-active': index === activeBackdrop }"
        :fetchpriority="index === 0 ? 'high' : 'low'"
        decoding="async"
      />
      <div class="absolute inset-0 bg-nova-navy-900/70" />
      <div class="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-nova-navy-900 to-transparent" />
    </div>

    <div
      class="flex-1 w-full max-w-[1240px] mx-auto px-5 tab:px-8 pt-[calc(var(--nav-h)+56px)] pb-10 tab:pb-12 flex flex-col items-center justify-center text-center gap-6 tab:gap-7"
    >
      <div
        v-enter="0"
        class="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-nova-navy-900/45 backdrop-blur-[14px] px-4 py-2 text-[13px] tracking-[0.04em] text-white"
      >
        <span class="home-hero__pulse w-2 h-2 rounded-full bg-nova-lime" />{{ eyebrow }}
      </div>

      <h1
        v-enter="1"
        class="m-0 font-display font-semibold text-white text-[clamp(46px,7.6vw,112px)] leading-[0.95] tracking-[-0.02em] max-w-[1160px]"
      >
        <template v-if="titleParts.accent">{{ titleParts.before }}<em class="text-nova-lime">{{ titleParts.accent }}</em>{{ titleParts.after }}</template>
        <template v-else>{{ title }}</template>
      </h1>

      <p v-enter="2" class="m-0 text-[17px] tab:text-[18px] leading-relaxed text-fg-on-dark-2 max-w-[600px]">{{ subtitle }}</p>

      <div v-enter="3" class="flex gap-3 flex-wrap justify-center">
        <NButton variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full">{{ t.common.requestQuote }}</NButton>
        <RouterLink
          :to="localePath('/portfolios')"
          class="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-nova-navy-900/45 backdrop-blur-[14px] px-[26px] py-[15px] text-[15px] font-semibold text-white no-underline transition-colors duration-nova hover:border-nova-lime"
        >
          {{ t.common.seeOurWork }} <NIcon name="arrow-up-right" :size="17" />
        </RouterLink>
      </div>
    </div>

    <div v-enter="4" class="w-full pb-6 tab:pb-8">
      <PartnerLogoBand on-dark />
    </div>
  </section>
</template>

<style scoped>
.home-hero__backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.12);
  /* Fade out, then snap back to the zoomed-in start once invisible. */
  transition:
    opacity 1.4s var(--ease-nova),
    transform 0s linear 1.4s;
}
.home-hero__backdrop.is-active {
  opacity: 1;
  transform: scale(1);
  transition:
    opacity 1.4s var(--ease-nova),
    transform 7s linear;
}
.home-hero__pulse {
  animation: home-hero-pulse 2s infinite;
}
@keyframes home-hero-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(12, 242, 93, 0.6);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(12, 242, 93, 0);
  }
}
</style>
