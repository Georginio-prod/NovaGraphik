<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { usePartners } from '@/composables/useEditable'
import { useI18n } from '@/i18n'

// Right under the home hero, with no title: the partners' logos, in grey round badges, scrolling
// endlessly with no band behind them. A logo takes its own colours under the
// mouse (or keyboard focus), and the band stops there to let it be seen.
// The list is drawn twice, the copy hidden from screen readers, so it never ends.

const SECONDS_PER_LOGO = 3

const { t } = useI18n()
const { items, load } = usePartners()
onMounted(load)

const logos = computed(() => items.value.filter((partner) => partner.logo_url))
const duration = computed(() => `${logos.value.length * SECONDS_PER_LOGO}s`)
const copies = [{ hidden: false }, { hidden: true }]
</script>

<template>
  <section v-if="logos.length" class="pt-5 pb-1 tab:pt-6 tab:pb-2 bg-nova-paper" :aria-label="t.home.partnersBand">
    <div class="logo-band" :style="{ '--band-duration': duration }">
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

@keyframes logo-band-scroll {
  to {
    transform: translateX(calc(-50% - var(--band-gap) / 2));
  }
}

@media (max-width: 759px) {
  .logo-band {
    --band-gap: 18px;
  }
  .logo-band__badge {
    width: 72px;
    height: 72px;
    padding: 12px;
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
