<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useWindowSize } from '@vueuse/core'
import { usePartners } from '@/composables/useEditable'
import { useI18n } from '@/i18n'

// The partners' names, in see-through grey between stars, scrolling endlessly
// along the bottom of the home hero. Under the mouse a name lights up, the band
// stops, and the partner's logo rises above it.
// The list is repeated, the copies hidden from screen readers, so the band never
// ends: half of the track is always wider than the screen, and the track slides
// by exactly that half before starting over on an identical picture.

/** Scrolling speed, in px per second (on the estimated width below). */
const SPEED_PX_PER_S = 42
/** Narrowest a name can be, per letter, and the room a star takes, in px: never more than the real width. */
const MIN_CHAR_PX = 8
const STAR_SLOT_PX = 56
/** The logo card stays this far, in px, from the band's ends. */
const LOGO_EDGE_PX = 52

const { t } = useI18n()
const { items, load } = usePartners()
onMounted(load)

const partners = computed(() => items.value.filter((partner) => partner.name.trim()))

const { width: windowWidth } = useWindowSize()
const listWidth = computed(() =>
  Math.max(1, partners.value.reduce((sum, { name }) => sum + name.length * MIN_CHAR_PX + STAR_SLOT_PX, 0)),
)
// Lists in each half of the track: enough to cover the screen, plus one.
const listsPerHalf = computed(() => Math.ceil(windowWidth.value / listWidth.value) + 1)
const copies = computed(() => Array.from({ length: listsPerHalf.value * 2 }, (_, index) => ({ hidden: index > 0 })))
const duration = computed(() => `${Math.round((listWidth.value * listsPerHalf.value) / SPEED_PX_PER_S)}s`)

// The logo shown above the name under the mouse.
const band = ref<HTMLElement | null>(null)
const shownLogo = ref<{ src: string; name: string; x: number } | null>(null)
const isLogoShown = ref(false)

function showLogo(event: MouseEvent, partner: { name: string; logo_url: string }) {
  if (!partner.logo_url || !band.value) return
  const bandBox = band.value.getBoundingClientRect()
  const nameBox = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const center = nameBox.left + nameBox.width / 2 - bandBox.left
  shownLogo.value = {
    src: partner.logo_url,
    name: partner.name,
    x: Math.min(Math.max(center, LOGO_EDGE_PX), bandBox.width - LOGO_EDGE_PX),
  }
  isLogoShown.value = true
}
function hideLogo() {
  isLogoShown.value = false
}
</script>

<template>
  <section v-if="partners.length" ref="band" class="name-band-wrap relative w-full" :aria-label="t.home.partnersBand">
    <div class="name-band" :style="{ '--band-duration': duration }">
      <ul class="name-band__track list-none m-0 p-0">
        <template v-for="(copy, copyIndex) in copies" :key="copyIndex">
          <li
            v-for="(partner, index) in partners"
            :key="`${copyIndex}-${partner.id}`"
            class="name-band__item"
            :aria-hidden="copy.hidden || undefined"
          >
            <span class="name-band__name" @mouseenter="showLogo($event, partner)" @mouseleave="hideLogo">{{ partner.name }}</span>
            <!-- A four-point sparkle and a five-point star, one after the other. -->
            <svg class="name-band__star" viewBox="0 0 24 24" aria-hidden="true">
              <path
                v-if="index % 2 === 0"
                d="M12 0c.7 6.3 5 10.9 12 12-7 1.1-11.3 5.7-12 12-.7-6.3-5-10.9-12-12C7 10.9 11.3 6.3 12 0Z"
              />
              <path v-else d="m12 1.5 3.1 6.9 7.4.8-5.5 5 1.6 7.3L12 17.8l-6.6 3.7L7 14.2l-5.5-5 7.4-.8L12 1.5Z" />
            </svg>
          </li>
        </template>
      </ul>
    </div>

    <div
      v-if="shownLogo"
      aria-hidden="true"
      class="name-band__logo"
      :class="{ 'is-shown': isLogoShown }"
      :style="{ left: `${shownLogo.x}px` }"
    >
      <img :src="shownLogo.src" alt="" />
    </div>
  </section>
</template>

<style scoped>
.name-band {
  --band-gap: 26px;
  overflow: hidden;
  border-block: 1px solid rgba(255, 255, 255, 0.1);
  mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
}

.name-band__track {
  display: flex;
  gap: var(--band-gap);
  width: max-content;
  animation: name-band-scroll var(--band-duration) linear infinite;
}
.name-band:hover .name-band__track {
  animation-play-state: paused;
}

.name-band__item {
  display: flex;
  align-items: center;
  gap: var(--band-gap);
}

/* A see-through grey name, white under the mouse. */
.name-band__name {
  display: block;
  padding-block: 18px;
  font-family: var(--font-sans);
  font-size: 19px;
  font-weight: 700;
  letter-spacing: 0.01em;
  white-space: nowrap;
  color: rgba(255, 255, 255, 0.42);
  cursor: default;
  transition: color 300ms var(--ease-nova);
}
.name-band__name:hover {
  color: #fff;
}

.name-band__star {
  flex: none;
  width: 15px;
  height: 15px;
  fill: var(--color-nova-lime);
  opacity: 0.55;
}

/* The logo, in a white disc rising above the name. */
.name-band__logo {
  position: absolute;
  bottom: calc(100% - 6px);
  z-index: 2;
  display: grid;
  place-items: center;
  width: 92px;
  height: 92px;
  padding: 14px;
  border-radius: 9999px;
  background: #fff;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.4);
  pointer-events: none;
  opacity: 0;
  translate: -50% 10px;
  scale: 0.85;
  transition:
    opacity 220ms var(--ease-nova),
    translate 300ms var(--ease-nova-out),
    scale 300ms var(--ease-nova-out);
}
.name-band__logo.is-shown {
  opacity: 1;
  translate: -50% 0;
  scale: 1;
}
/* A small point under the disc, towards the name. */
.name-band__logo::after {
  content: '';
  position: absolute;
  bottom: -5px;
  left: 50%;
  width: 12px;
  height: 12px;
  background: #fff;
  rotate: 45deg;
  translate: -50% 0;
}
.name-band__logo img {
  position: relative;
  z-index: 1;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

@keyframes name-band-scroll {
  to {
    transform: translateX(calc(-50% - var(--band-gap) / 2));
  }
}

@media (max-width: 759px) {
  .name-band {
    --band-gap: 18px;
  }
  .name-band__name {
    padding-block: 14px;
    font-size: 16px;
  }
  .name-band__star {
    width: 12px;
    height: 12px;
  }
  .name-band__logo {
    width: 76px;
    height: 76px;
    padding: 12px;
  }
}

/* Still names, scrolled by hand. */
@media (prefers-reduced-motion: reduce) {
  .name-band {
    overflow-x: auto;
    mask-image: none;
  }
  .name-band__track {
    animation: none;
  }
  .name-band__track li[aria-hidden='true'] {
    display: none;
  }
}
</style>
