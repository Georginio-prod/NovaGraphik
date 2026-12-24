<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useEventListener, useRafFn } from '@vueuse/core'
import NButton from '@/components/base/NButton.vue'
import {
  LOGO_404_VIEW,
  LOGO_404_VIEWBOX,
  LOGO_FOUR_AFTER,
  LOGO_FOUR_BEFORE,
  LOGO_LEAF_CIRCLE,
  LOGO_NORTH,
  LOGO_WHEEL_CLIP,
  LOGO_WHEEL_RADIUS,
} from '@/components/base/logo404'
import { LOGO_COMPASS_CENTER, LOGO_MARK, LOGO_RING, compassRotation } from '@/components/base/logoCompass'
import { useHeroUnderNav } from '@/composables/useNavSurface'
import { useSeo } from '@/composables/useSeo'
import { useI18n } from '@/i18n'
import { MAX_SWING_SECONDS, headingTo, isNeedleStill, swingNeedle, type Needle, type Point } from '@/lib/compassNeedle'
import { prefersReducedMotion } from '@/lib/gsap'
import { splitAccent } from '@/lib/hero'
import { bindPunctuation } from '@/lib/typography'

// "Lost its bearings": 404 written like the Nova logo, whose O is a compass, on a
// sea chart. Our mascot stands at the wheel. The needle looks for the north, finds
// the way back (the main button), then follows the visitor's pointer.

type LostContent = 'page' | 'article' | 'project' | 'member' | 'promotion'

const props = defineProps<{ content: LostContent }>()

const BACK_PATHS: Record<LostContent, string> = {
  page: '/',
  article: '/blogs',
  project: '/portfolios',
  member: '/#equipe',
  promotion: '/promotions',
}

const MASCOT = { small: '/assets/contact/mascotte-contact-620.webp', large: '/assets/contact/mascotte-contact-980.webp' }

/** Wrong headings the needle tries, right then left, before it finds its way. */
const LOST_HEADINGS = [130, -35, 105]
const LOST_HEADING_SECONDS = 0.45

/** The chart: a line every 11.25° through the compass, the eight main ones stronger. */
const CHART_LINES = Array.from({ length: 16 }, (_, index) => ({ angle: index * 11.25, isMain: index % 4 === 0 }))
const CHART_CIRCLES = [250, 430, 650, 910]

/** Centre of the compass in the stage, in % of its size. */
const COMPASS_SPOT = {
  left: ((LOGO_COMPASS_CENTER.x - LOGO_404_VIEW.x) / LOGO_404_VIEW.width) * 100,
  top: ((LOGO_COMPASS_CENTER.y - LOGO_404_VIEW.y) / LOGO_404_VIEW.height) * 100,
}

const { t, localePath } = useI18n()
const words = computed(() => t.value.notFound[props.content])
const title = computed(() => splitAccent(words.value.title, t.value.notFound.accent))

useHeroUnderNav(() => 'dark')
useSeo({
  title: () => t.value.seo.pages.notFound.title,
  description: () => t.value.seo.pages.notFound.description,
  noindex: true,
})

const hero = ref<HTMLElement | null>(null)
const dial = ref<SVGCircleElement | null>(null)
const wheel = ref<SVGGElement | null>(null)
const actions = ref<HTMLElement | null>(null)

let needle: Needle = { angle: 0, velocity: 0 }
let heading = 0
let secondsLost = 0

function centreOf(element: Element): Point {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

function drawNeedle() {
  wheel.value?.setAttribute('transform', compassRotation(needle.angle))
}

const { pause: restNeedle, resume: wakeNeedle } = useRafFn(
  ({ delta }) => {
    const seconds = Math.min(delta / 1000, MAX_SWING_SECONDS)
    secondsLost += seconds
    const lostHeading: number | undefined = LOST_HEADINGS[Math.floor(secondsLost / LOST_HEADING_SECONDS)]
    needle = swingNeedle(needle, lostHeading ?? heading, seconds)
    drawNeedle()
    if (lostHeading === undefined && isNeedleStill(needle, heading)) restNeedle()
  },
  { immediate: false },
)

function pointTo(target: Point) {
  if (!dial.value) return
  heading = headingTo(centreOf(dial.value), target)
  if (!prefersReducedMotion) return wakeNeedle()
  needle = { angle: heading, velocity: 0 }
  drawNeedle()
}

function pointToWayBack() {
  const wayBack = actions.value?.querySelector('a')
  if (wayBack) pointTo(centreOf(wayBack))
}

onMounted(() => {
  pointToWayBack()
  // The site's fonts can move the button when they arrive late.
  void document.fonts.ready.then(pointToWayBack)
  if (prefersReducedMotion) return
  useEventListener(hero, ['pointermove', 'pointerdown'], ({ clientX, clientY }) => pointTo({ x: clientX, y: clientY }), { passive: true })
  useEventListener(hero, 'pointerleave', pointToWayBack)
  useEventListener(hero, 'focusin', ({ target }) => pointTo(centreOf(target as Element)))
  useEventListener('resize', pointToWayBack, { passive: true })
})
</script>

<template>
  <section ref="hero" class="lost relative isolate overflow-hidden -mt-[var(--nav-h)] bg-nova-navy flex items-center">
    <div class="lost__grid w-full max-w-[1200px] mx-auto px-5 tab:px-8 grid items-center">
      <div class="relative z-10 flex flex-col gap-5 tab:gap-6 min-w-0">
        <h1
          v-enter="0"
          class="lost__title m-0 font-display font-semibold text-white leading-[0.98] tracking-[-0.015em] text-balance"
        >{{ title.before }}<em class="text-nova-lime">{{ title.accent }}</em>{{ title.after }}</h1>
        <p v-enter="1" class="m-0 text-[17px] tab:text-[18px] leading-relaxed text-fg-on-dark-2 text-pretty max-w-[480px]">
          {{ bindPunctuation(words.text) }}
        </p>
        <div ref="actions" v-enter="2" class="flex gap-3 flex-wrap mt-1">
          <NButton variant="accent" size="lg" :to="BACK_PATHS[content]" class="!rounded-full">{{ words.back }}</NButton>
          <NButton v-if="content === 'page'" variant="ghostDark" size="lg" to="/portfolios" class="!rounded-full">{{ t.common.seeOurWork }}</NButton>
          <NButton v-else variant="ghostDark" size="lg" to="/" class="!rounded-full">{{ t.notFound.page.back }}</NButton>
        </div>
        <p v-enter="3" class="m-0 flex flex-wrap items-baseline gap-x-4 text-[15px] text-fg-on-dark-2">
          <span class="basis-full desk:basis-auto">{{ bindPunctuation(t.notFound.maybe) }}</span>
          <RouterLink
            v-for="suggestion in t.notFound.suggestions"
            :key="suggestion.path"
            :to="localePath(suggestion.path)"
            class="lost__link text-white"
          >{{ suggestion.label }}</RouterLink>
        </p>
      </div>

      <div v-enter="1" class="lost-stage relative" role="img" aria-label="404">
        <svg
          class="lost-chart absolute"
          :style="{ left: `${COMPASS_SPOT.left}%`, top: `${COMPASS_SPOT.top}%` }"
          viewBox="-1000 -1000 2000 2000"
          fill="none"
          stroke="#fff"
        >
          <line
            v-for="{ angle, isMain } in CHART_LINES"
            :key="angle"
            x1="-1000"
            x2="1000"
            :transform="`rotate(${angle})`"
            :stroke-opacity="isMain ? 0.16 : 0.07"
          />
          <circle v-for="radius in CHART_CIRCLES" :key="radius" :r="radius" stroke-opacity="0.1" />
        </svg>

        <img
          class="lost-stage__mascot absolute select-none"
          :src="MASCOT.large"
          :srcset="`${MASCOT.small} 500w, ${MASCOT.large} 790w`"
          sizes="(min-width: 760px) 27vw, 56vw"
          width="790"
          height="980"
          alt=""
          decoding="async"
          draggable="false"
        />

        <svg class="absolute inset-0 w-full h-full overflow-visible" :viewBox="LOGO_404_VIEWBOX">
          <defs>
            <clipPath id="lost-leaves"><circle v-bind="LOGO_LEAF_CIRCLE" /></clipPath>
            <clipPath id="lost-wheel"><path :d="LOGO_WHEEL_CLIP" /></clipPath>
          </defs>
          <!-- A gap of sea around the digits and the wheel, as between the letters of the logo. -->
          <g class="lost-stage__gap">
            <path v-for="four in [LOGO_FOUR_BEFORE, LOGO_FOUR_AFTER]" :key="four.transform" v-bind="four" />
            <circle ref="dial" :cx="LOGO_COMPASS_CENTER.x" :cy="LOGO_COMPASS_CENTER.y" :r="LOGO_WHEEL_RADIUS" />
          </g>
          <g fill="#fff" fill-rule="evenodd">
            <path v-for="four in [LOGO_FOUR_BEFORE, LOGO_FOUR_AFTER]" :key="four.transform" v-bind="four" />
            <path v-bind="LOGO_RING" />
          </g>
          <g clip-path="url(#lost-leaves)" :fill="LOGO_MARK.fill" fill-rule="evenodd">
            <path v-for="four in [LOGO_FOUR_BEFORE, LOGO_FOUR_AFTER]" :key="four.transform" v-bind="four" />
          </g>
          <g ref="wheel">
            <g clip-path="url(#lost-wheel)"><path v-bind="LOGO_MARK" /></g>
            <path class="lost-stage__north" :d="LOGO_NORTH" />
          </g>
        </svg>

        <p class="lost-stage__bubble absolute m-0">{{ t.notFound.mascot }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lost {
  min-height: clamp(560px, 100svh, 960px);
}
.lost__grid {
  gap: 24px;
  padding-top: calc(var(--nav-h) + 12px);
  padding-bottom: 44px;
}
.lost__title {
  font-size: clamp(42px, 4.5vw + 15px, 80px);
}
.lost__link {
  padding-block: 6px;
  text-decoration: underline;
  text-decoration-color: var(--color-nova-lime);
  text-decoration-thickness: 1px;
  text-underline-offset: 5px;
  transition: color var(--duration-nova) var(--ease-nova);
}
.lost__link:hover {
  color: var(--color-nova-lime);
}
.lost :deep(a:focus-visible) {
  outline: 2px solid var(--color-nova-lime);
  outline-offset: 4px;
}

/* On phones the visual opens the page, as large as it can be with the main button still
   on the first screen (390px: what the menu, the texts and the button take). It stands
   beside the text on wider screens and on phones held sideways. */
.lost-stage {
  order: -1;
  justify-self: start;
  width: clamp(200px, calc((100svh - 390px) * 1.08), 100%);
  aspect-ratio: 352 / 326;
  container-type: inline-size;
}
@media (min-width: 760px), (orientation: landscape) and (max-height: 520px) {
  .lost__grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.12fr);
    gap: clamp(24px, 4vw, 56px);
  }
  .lost-stage {
    order: 0;
    justify-self: center;
    width: min(100%, calc((100svh - var(--nav-h) - 60px) * 1.08), 640px);
  }
}
@media (orientation: landscape) and (max-height: 520px) {
  .lost {
    min-height: 100svh;
  }
  .lost__grid {
    align-items: start;
    padding-bottom: 24px;
  }
  .lost__title {
    font-size: 34px;
  }
}

.lost-chart {
  width: 1300px;
  height: 1300px;
  max-width: none;
  translate: -50% -50%;
  pointer-events: none;
  /* Strongest around the compass, faint by the time it reaches the text. */
  mask-image: radial-gradient(closest-side, #000 22%, rgba(0, 0, 0, 0.4) 46%, transparent);
}
.lost-chart * {
  vector-effect: non-scaling-stroke;
}
@media (min-width: 760px) {
  .lost-chart {
    width: 2800px;
    height: 2800px;
  }
}

/* Behind the digits: cut at the thighs, where the wheel hides him. */
.lost-stage__mascot {
  left: 22.6%;
  top: 3%;
  width: 57.4%;
  height: auto;
  clip-path: inset(0 0 13% 0);
  animation: lost-mascot-rise 0.8s var(--ease-nova-out) 0.1s backwards;
}
.lost-stage__gap {
  fill: var(--color-nova-navy);
  stroke: var(--color-nova-navy);
  stroke-width: 9px;
  stroke-linejoin: round;
}
.lost-stage__north {
  fill: var(--color-nova-lime);
  stroke: var(--color-nova-navy);
  stroke-width: 1.4px;
  stroke-linejoin: round;
}

/* He speaks once the needle has stopped looking. */
.lost-stage__bubble {
  left: 68%;
  top: 2%;
  padding: 2.4cqw 3.2cqw;
  border-radius: 16px 16px 16px 4px;
  background: linear-gradient(135deg, var(--color-nova-teal), var(--color-nova-teal-deep));
  border: 1px solid rgba(12, 242, 93, 0.35);
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.28);
  font-size: clamp(13px, 3cqw, 17px);
  font-weight: 600;
  line-height: 1.25;
  white-space: pre;
  color: #fff;
  transform-origin: 0 100%;
  animation: lost-bubble-pop 0.42s var(--ease-nova-out) 1.5s backwards;
}

@keyframes lost-mascot-rise {
  from {
    opacity: 0;
    transform: translateY(14%);
  }
}
@keyframes lost-bubble-pop {
  from {
    opacity: 0;
    transform: scale(0.7);
  }
}
</style>
