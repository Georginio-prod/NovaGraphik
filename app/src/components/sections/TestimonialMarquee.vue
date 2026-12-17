<script setup lang="ts">
import { computed } from 'vue'
import type { ShownTestimonial } from '@/lib/partners'
import { novaGrad } from '@/lib/gradients'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

// A band of testimonials scrolling on its own, in a loop. The cards are drawn
// twice, the copy hidden from screen readers, so the band never runs out. It
// stops under the mouse or keyboard focus, to let people read; with reduced
// motion it stands still and scrolls by hand instead.
const props = defineProps<{ items: ShownTestimonial[]; reverse?: boolean }>()

const { t } = useI18n()

const SECONDS_PER_CARD = 9
const duration = computed(() => `${props.items.length * SECONDS_PER_CARD}s`)
const copies = [{ hidden: false }, { hidden: true }]
</script>

<template>
  <div class="marquee" :class="{ 'marquee--reverse': reverse }" :style="{ '--marquee-duration': duration }">
    <div class="marquee__track">
      <template v-for="(copy, copyIndex) in copies" :key="copyIndex">
        <figure
          v-for="(testimonial, i) in items"
          :key="`${copyIndex}-${testimonial.key}`"
          :aria-hidden="copy.hidden || undefined"
          class="marquee__card m-0 shrink-0 w-[280px] tab:w-[360px] bg-nova-surface border border-line rounded-lg p-6 tab:p-7 shadow-nova-sm flex flex-col gap-4"
          :class="{ 'marquee__copy': copy.hidden }"
        >
          <NIcon name="quote" :size="26" color="#0cf25d" />
          <blockquote class="font-display text-[18px] tab:text-xl leading-snug italic text-fg-1 m-0 flex-1">
            {{ t.partners.quote(testimonial.quote) }}
          </blockquote>
          <figcaption class="flex items-center gap-3 border-t border-line pt-4">
            <img
              v-if="testimonial.logo"
              :src="testimonial.logo"
              alt=""
              loading="lazy"
              class="w-12 h-12 rounded-md object-contain bg-white border border-line p-1 shrink-0"
            />
            <div v-else class="w-12 h-12 rounded-full shrink-0" :style="{ background: novaGrad(i) }" />
            <div class="min-w-0">
              <div class="font-semibold text-sm text-fg-1">{{ testimonial.author_name }}</div>
              <div class="text-xs text-fg-3">{{ testimonial.author_role }}</div>
            </div>
          </figcaption>
        </figure>
      </template>
    </div>
  </div>
</template>

<style scoped>
.marquee {
  --marquee-gap: 24px;
  overflow: hidden;
  /* Cards fade in and out at both edges instead of being cut. */
  mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
}

.marquee__track {
  display: flex;
  align-items: stretch;
  gap: var(--marquee-gap);
  width: max-content;
  padding-block: 12px;
  animation: marquee-scroll var(--marquee-duration) linear infinite;
}
.marquee--reverse .marquee__track {
  animation-direction: reverse;
}
.marquee:hover .marquee__track,
.marquee:focus-within .marquee__track {
  animation-play-state: paused;
}

/* One full set of cards plus the gap before the copy: the copy then sits exactly where the first set started. */
@keyframes marquee-scroll {
  to {
    transform: translateX(calc(-50% - var(--marquee-gap) / 2));
  }
}

@media (prefers-reduced-motion: reduce) {
  .marquee {
    overflow-x: auto;
    mask-image: none;
    scroll-snap-type: x mandatory;
  }
  .marquee__track {
    animation: none;
  }
  .marquee__card {
    scroll-snap-align: start;
  }
  .marquee__copy {
    display: none;
  }
}
</style>
