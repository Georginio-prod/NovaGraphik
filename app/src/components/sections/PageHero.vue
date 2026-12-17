<script setup lang="ts">
import { computed } from 'vue'
import { splitAccent } from '@/lib/hero'
import type { PageHeroSurface } from '@/lib/pageHeroes'
import { useHeroUnderNav } from '@/composables/useNavSurface'

// Shared frame of the page heroes: full bleed under the see-through navbar pill,
// one charter surface, the title (with its lime italic word) on the left and the
// page's own living visual on the right. Pages fill three slots:
// - backdrop: decorative layer behind everything,
// - default: the visual beside the title,
// - band: a full-width strip closing the hero.
const props = withDefaults(
  defineProps<{
    eyebrow: string
    title: string
    /** Word of the title set in lime italic. */
    accent?: string
    intro?: string
    surface?: PageHeroSurface
  }>(),
  { accent: '', intro: '', surface: 'encre' },
)

interface SurfacePalette {
  background: string
  eyebrow: string
}

const SURFACES: Record<PageHeroSurface, SurfacePalette> = {
  marine: { background: 'bg-nova-navy', eyebrow: 'text-nova-lime' },
  encre: { background: 'bg-nova-navy-900', eyebrow: 'text-nova-lime' },
  // Lime small caps lack contrast on Sarcelle: the eyebrow turns white there.
  sarcelle: { background: 'bg-nova-teal', eyebrow: 'text-white' },
  'sarcelle-profonde': { background: 'bg-nova-teal-deep', eyebrow: 'text-nova-lime' },
  nuit: { background: 'bg-nova-ink', eyebrow: 'text-nova-lime' },
}

const palette = computed(() => SURFACES[props.surface])
const titleParts = computed(() => splitAccent(props.title, props.accent))

useHeroUnderNav(() => 'dark')
</script>

<template>
  <section
    class="relative isolate overflow-hidden -mt-[var(--nav-h)] min-h-[clamp(620px,90svh,860px)] flex flex-col"
    :class="palette.background"
  >
    <div aria-hidden="true" class="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
      <slot name="backdrop" />
    </div>

    <div class="flex-1 flex items-center">
      <div
        class="w-full max-w-[1200px] mx-auto px-5 tab:px-8 pt-[calc(var(--nav-h)+44px)] pb-14 tab:pb-20 grid items-center gap-12 desk:gap-16 desk:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]"
      >
        <div class="flex flex-col gap-5 tab:gap-6 min-w-0">
          <div v-enter="0" class="font-glyphic text-xs font-semibold tracking-[0.22em] uppercase" :class="palette.eyebrow">
            {{ eyebrow }}
          </div>
          <h1
            v-enter="1"
            class="m-0 font-display font-semibold text-white text-[clamp(42px,5.6vw,80px)] leading-[0.98] tracking-[-0.015em] text-balance"
          >
            <template v-if="titleParts.accent">{{ titleParts.before }}<em class="text-nova-lime">{{ titleParts.accent }}</em>{{ titleParts.after }}</template>
            <template v-else>{{ title }}</template>
          </h1>
          <p v-if="intro" v-enter="2" class="m-0 text-[17px] tab:text-[18px] leading-relaxed text-fg-on-dark-2 max-w-[540px]">
            {{ intro }}
          </p>
          <div v-if="$slots.actions" v-enter="3" class="flex gap-3 flex-wrap mt-1">
            <slot name="actions" />
          </div>
        </div>

        <div v-if="$slots.default" v-enter="2" class="relative min-w-0">
          <slot />
        </div>
      </div>
    </div>

    <slot name="band" />
  </section>
</template>
