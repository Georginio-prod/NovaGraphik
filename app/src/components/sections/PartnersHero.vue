<script setup lang="ts">
import { computed } from 'vue'
import { splitAccent } from '@/lib/hero'
import type { Partner } from '@/lib/api'
import { useHeroUnderNav } from '@/composables/useNavSurface'
import NButton from '@/components/base/NButton.vue'
import { useI18n } from '@/i18n'

// The partners' hero: a cheerful group taking a selfie rises from the hero's
// floor in front of a Nova arch. The picture is cut at its bottom and sides;
// the bottom meets the hero's edge and the sides meet the arch's straight
// sides, while heads and raised thumbs break out above the curve. Partner logos
// float around like stickers and a small card counts the brands.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  partners: Pick<Partner, 'id' | 'name' | 'logo_url'>[]
}>()

const { t } = useI18n()
useHeroUnderNav(() => 'dark')

const titleParts = computed(() => splitAccent(props.title, props.accent))

const GROUP = {
  small: '/assets/partners/groupe-partenaires-720.webp',
  large: '/assets/partners/groupe-partenaires-1200.webp',
}

// Sticker spots in % of the stage, all over the empty sky between the heads.
const STICKER_SPOTS = [
  { left: 14.5, top: 22, size: 'lg', delay: 0 },
  { left: 49.5, top: 28, size: 'sm', delay: 1.4 },
  { left: 66, top: 19, size: 'md', delay: 0.7 },
  { left: 93, top: 19, size: 'lg', delay: 2.1 },
] as const

const withLogo = computed(() => props.partners.filter(({ logo_url }) => logo_url))
const stickers = computed(() =>
  STICKER_SPOTS.flatMap((spot, index) => {
    const partner = withLogo.value[index]
    return partner ? [{ ...spot, partner }] : []
  }),
)
// The count card shows the next three logos, not those already on stickers.
const countFaces = computed(() => withLogo.value.slice(STICKER_SPOTS.length, STICKER_SPOTS.length + 3))

function goToTestimonials() {
  document.getElementById('temoignages')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <section class="relative isolate overflow-hidden -mt-[var(--nav-h)] bg-nova-ink">
    <div aria-hidden="true" class="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
      <div class="partners-hero__stars absolute inset-0" />
      <div class="absolute right-[-12%] bottom-[-30%] w-[820px] h-[820px] rounded-full bg-nova-teal/30 blur-[150px]" />
    </div>

    <div
      class="partners-hero__row mx-auto px-5 tab:px-8 pt-[calc(var(--nav-h)+44px)] flex flex-col gap-12 desk:flex-row desk:justify-center desk:gap-10"
    >
      <div class="partners-hero__text flex flex-col gap-5 tab:gap-6 min-w-0 desk:self-end desk:justify-center desk:shrink-0">
        <div v-enter="0" class="font-glyphic text-xs font-semibold tracking-[0.22em] uppercase text-nova-lime">
          {{ eyebrow }}
        </div>
        <h1
          v-enter="1"
          class="m-0 font-display font-semibold text-white text-[clamp(40px,4vw,60px)] leading-[0.98] tracking-[-0.015em] text-balance"
        >
          <template v-if="titleParts.accent">{{ titleParts.before }}<em class="text-nova-lime">{{ titleParts.accent }}</em>{{ titleParts.after }}</template>
          <template v-else>{{ title }}</template>
        </h1>
        <p v-enter="2" class="m-0 text-[17px] tab:text-[18px] leading-relaxed text-fg-on-dark-2 max-w-[520px]">{{ intro }}</p>
        <div v-enter="3" class="flex gap-2.5 flex-wrap mt-1">
          <NButton variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full !px-[18px]">{{ t.partners.becomePartner }}</NButton>
          <NButton variant="ghostDark" size="lg" icon="chevron-down" class="!rounded-full !px-[18px]" @click="goToTestimonials">
            {{ t.partners.wallCta }}
          </NButton>
        </div>
      </div>

      <div v-enter="2" class="partners-stage relative self-center desk:self-end desk:shrink-0 w-[calc(100%+20px)] tab:w-full max-w-[820px] desk:max-w-none aspect-[4/3]" aria-hidden="true">
        <div class="partners-stage__ring absolute rounded-t-full" />
        <div class="partners-stage__arch absolute inset-0 rounded-t-full" />
        <img
          class="absolute inset-x-0 bottom-0 w-full h-auto select-none"
          :src="GROUP.large"
          :srcset="`${GROUP.small} 720w, ${GROUP.large} 1200w`"
          sizes="(min-width: 1040px) 960px, (min-width: 760px) 820px, 100vw"
          width="1200"
          height="800"
          alt=""
          fetchpriority="high"
          decoding="async"
          draggable="false"
        />

        <span
          v-for="sticker in stickers"
          :key="sticker.partner.id"
          class="absolute -translate-x-1/2 -translate-y-1/2"
          :class="`partners-sticker--${sticker.size}`"
          :style="{ left: `${sticker.left}%`, top: `${sticker.top}%` }"
        >
          <span
            class="partners-sticker block w-full aspect-square rounded-full bg-white overflow-hidden"
            :style="{ animationDelay: `-${sticker.delay}s` }"
          >
            <img :src="sticker.partner.logo_url" alt="" class="w-full h-full object-contain p-[11%]" loading="lazy" decoding="async" />
          </span>
        </span>

        <div
          v-if="withLogo.length"
          class="partners-count absolute left-[-28px] bottom-[7%] hidden tab:flex items-center gap-3 rounded-2xl bg-white pl-2.5 pr-4 py-2.5"
        >
          <div class="flex">
            <span
              v-for="(partner, index) in countFaces"
              :key="partner.id"
              class="w-10 h-10 tab:w-11 tab:h-11 rounded-full bg-white ring-[3px] ring-white overflow-hidden shadow-[0_0_0_1px_rgba(12,26,31,0.1)]"
              :class="{ '-ml-3': index > 0 }"
            >
              <img :src="partner.logo_url" alt="" class="w-full h-full object-contain p-[3px]" loading="lazy" decoding="async" />
            </span>
          </div>
          <div class="leading-tight">
            <div class="font-sans font-bold text-[20px] tab:text-[22px] text-nova-ink tabular-nums">{{ withLogo.length }}</div>
            <div class="text-[12px] tab:text-[13px] text-fg-2 max-w-[124px]">{{ t.partners.wallCount }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.partners-hero__stars {
  background-image:
    radial-gradient(1.5px 1.5px at 24px 36px, rgba(255, 255, 255, 0.55), transparent),
    radial-gradient(1px 1px at 132px 88px, rgba(255, 255, 255, 0.45), transparent),
    radial-gradient(1.5px 1.5px at 206px 162px, rgba(12, 242, 93, 0.55), transparent),
    radial-gradient(1px 1px at 72px 196px, rgba(255, 255, 255, 0.4), transparent),
    radial-gradient(1px 1px at 180px 24px, rgba(255, 255, 255, 0.35), transparent);
  background-size: 240px 220px;
  animation: partners-twinkle 5s ease-in-out infinite alternate;
}

/* On a large screen the text and the stage make one group, centred on the
   page. The stage takes the width left beside the text (its lime ring kept on
   screen), as tall as the hero allows under the menu; the text sits level with
   the middle of the stage. */
@media (min-width: 760px) {
  .partners-stage__ring {
    inset: -18px -18px 0 -18px;
  }
}
@media (min-width: 1040px) {
  .partners-hero__row {
    --stage-w: min(
      calc(100vw - 64px - clamp(400px, 34vw, 480px) - 40px - 52px),
      calc((min(92svh, 860px) - 104px) * 4 / 3)
    );
  }
  .partners-hero__text {
    width: clamp(400px, 34vw, 480px);
    min-height: calc(var(--stage-w) * 3 / 4);
  }
  .partners-stage {
    width: var(--stage-w);
  }
}

/* Sarcelle at the top, deep sarcelle where the group stands. */
.partners-stage__arch {
  background:
    radial-gradient(70% 55% at 50% 22%, rgba(12, 242, 93, 0.16), transparent 70%),
    linear-gradient(180deg, var(--color-nova-teal) 0%, var(--color-nova-teal-deep) 58%, var(--color-nova-navy-900) 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

/* A thin lime arch echoing the stage, a little wider. */
.partners-stage__ring {
  inset: -8px -8px 0 -8px;
  border: 1.5px solid rgba(12, 242, 93, 0.35);
  border-bottom: 0;
}

.partners-sticker {
  box-shadow: 0 14px 30px -12px rgba(0, 0, 0, 0.55), 0 0 0 4px rgba(255, 255, 255, 0.14);
  animation: partners-float 6s ease-in-out infinite;
}
/* Sizes follow the stage's width. */
.partners-sticker--lg {
  width: clamp(48px, 11%, 96px);
}
.partners-sticker--md {
  width: clamp(42px, 9.5%, 84px);
}
.partners-sticker--sm {
  width: clamp(36px, 8%, 70px);
}

.partners-count {
  box-shadow: 0 22px 44px -18px rgba(0, 0, 0, 0.6);
}

@keyframes partners-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}

@keyframes partners-twinkle {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .partners-sticker,
  .partners-hero__stars {
    animation: none;
  }
}
</style>
