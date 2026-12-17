<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useWindowSize } from '@vueuse/core'
import { usePartners } from '@/composables/useEditable'
import { useI18n } from '@/i18n'

// The partners' logos, with no title, in grey round badges scrolling endlessly
// with no band behind them. On paper by default; `onDark` sets them, smaller and
// see-through, along the bottom of the home hero image. A logo takes its own colours under the
// mouse (or keyboard focus), and the band stops there to let it be seen.
// The list is repeated, the copies hidden from screen readers, so the band never
// ends: half of the track is always wider than the screen, and the track slides
// by exactly that half before starting over on an identical picture.

const props = defineProps<{ onDark?: boolean }>()

const SECONDS_PER_LOGO = 3

const { t } = useI18n()
const { items, load } = usePartners()
onMounted(load)

const logos = computed(() => items.value.filter((partner) => partner.logo_url))
/** Narrowest badge plus gap, in px (on a phone): a list is never narrower than this per logo. */
const MIN_SLOT_PX = 82

const { width: windowWidth } = useWindowSize()
// Lists in each half of the track: enough to cover the screen, plus one.
const listsPerHalf = computed(() => Math.ceil(windowWidth.value / Math.max(1, logos.value.length * MIN_SLOT_PX)) + 1)
const copies = computed(() => Array.from({ length: listsPerHalf.value * 2 }, (_, index) => ({ hidden: index > 0 })))
const duration = computed(() => `${logos.value.length * SECONDS_PER_LOGO * listsPerHalf.value}s`)
</script>

<template>
  <section
    v-if="logos.length"
    :class="props.onDark ? 'w-full' : 'pt-5 pb-1 tab:pt-6 tab:pb-2 bg-nova-paper'"
    :aria-label="t.home.partnersBand"
  >
    <div class="logo-band" :class="{ 'logo-band--dark': props.onDark }" :style="{ '--band-duration': duration }">
      <ul class="logo-band__track list-none m-0 p-0">
        <template v-for="(copy, copyIndex) in copies" :key="copyIndex">
          <li v-for="partner in logos" :key="`${copyIndex}-${partner.id}`" :aria-hidden="copy.hidden || undefined">
            <span class="logo-band__badge" :title="copy.hidden ? undefined : partner.name" :tabindex="copy.hidden ? undefined : 0">
              <img :src="partner.logo_url" :alt="copy.hidden ? '' : partner.name" loading="lazy" />
            </span>
          </li>
        </template>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.logo-band {
  --band-gap: 28px;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.logo-band__track {
  display: flex;
  gap: var(--band-gap);
  width: max-content;
  padding-block: 6px;
  animation: logo-band-scroll var(--band-duration) linear infinite;
}
.logo-band:hover .logo-band__track,
.logo-band:focus-within .logo-band__track {
  animation-play-state: paused;
}

/* A grey disc; white logo backgrounds melt into it, then turn white again in colour. */
.logo-band__badge {
  display: grid;
  place-items: center;
  width: 92px;
  height: 92px;
  border-radius: 9999px;
  background: #e6eaea;
  padding: 16px;
  box-sizing: border-box;
  outline: none;
  transition:
    background-color 300ms var(--ease-nova),
    box-shadow 300ms var(--ease-nova),
    scale 300ms var(--ease-nova-out);
}
.logo-band__badge img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  mix-blend-mode: multiply;
  filter: grayscale(1) contrast(0.9);
  opacity: 0.7;
  transition:
    filter 300ms var(--ease-nova),
    opacity 300ms var(--ease-nova);
}
.logo-band__badge:hover,
.logo-band__badge:focus-visible {
  background: #fff;
  box-shadow: 0 10px 26px rgba(2, 44, 61, 0.16);
  scale: 1.06;
}
.logo-band__badge:focus-visible {
  box-shadow:
    0 0 0 3px var(--color-nova-lime),
    0 10px 26px rgba(2, 44, 61, 0.16);
}
.logo-band__badge:hover img,
.logo-band__badge:focus-visible img {
  filter: none;
  opacity: 1;
}

/* Over the hero image: smaller see-through grey discs, solid and in colour on hover. */
.logo-band--dark {
  --band-gap: 22px;
  mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
}
.logo-band--dark .logo-band__badge {
  width: 76px;
  height: 76px;
  padding: 13px;
  isolation: isolate;
  opacity: 0.62;
  transition:
    background-color 300ms var(--ease-nova),
    box-shadow 300ms var(--ease-nova),
    opacity 300ms var(--ease-nova),
    scale 300ms var(--ease-nova-out);
}
.logo-band--dark .logo-band__badge:hover,
.logo-band--dark .logo-band__badge:focus-visible {
  opacity: 1;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.35);
}

@keyframes logo-band-scroll {
  to {
    transform: translateX(calc(-50% - var(--band-gap) / 2));
  }
}

@media (max-width: 759px) {
  .logo-band {
    --band-gap: 18px;
  }
  .logo-band__badge,
  .logo-band--dark .logo-band__badge {
    width: 64px;
    height: 64px;
    padding: 11px;
  }
}

/* Still logos, scrolled by hand. */
@media (prefers-reduced-motion: reduce) {
  .logo-band {
    overflow-x: auto;
    mask-image: none;
  }
  .logo-band__track {
    animation: none;
  }
  .logo-band__track li[aria-hidden='true'] {
    display: none;
  }
}
</style>
