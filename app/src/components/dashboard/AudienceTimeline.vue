<script setup lang="ts">
import { computed, ref } from 'vue'

export interface TimelineBar {
  key: string
  /** Under the axis: « 17 déc. », « 14 h ». */
  axisLabel: string
  /** In the tooltip and the peak: « jeudi 17 décembre », « jeudi 17 décembre à 14 h ». */
  longLabel: string
  visitors: number
  pageviews: number
}

const props = defineProps<{
  title: string
  /** « Jour le plus actif », « Heure la plus active ». */
  peakLabel: string
  bars: TimelineBar[]
}>()

// Near an edge, the tooltip opens towards the inside so it stays readable.
const EDGE_ZONE = 0.15

const hoveredIndex = ref<number | null>(null)
const hovered = computed(() => (hoveredIndex.value === null ? null : props.bars[hoveredIndex.value]))

const peak = computed(() => props.bars.reduce<TimelineBar | null>((best, bar) => (bar.visitors > (best?.visitors ?? 0) ? bar : best), null))
const peakVisitors = computed(() => Math.max(1, peak.value?.visitors ?? 0))

const axisBars = computed(() => {
  const bars = props.bars
  return bars.length ? [bars[0], bars[Math.floor(bars.length / 2)], bars[bars.length - 1]] : []
})

const tooltipPosition = computed(() => {
  if (hoveredIndex.value === null || !hovered.value) return {}
  const center = (hoveredIndex.value + 0.5) / props.bars.length
  const shift = center < EDGE_ZONE ? '0%' : center > 1 - EDGE_ZONE ? '-100%' : '-50%'
  return {
    left: `${center * 100}%`,
    bottom: `calc(${heightOf(hovered.value.visitors)} + 8px)`,
    transform: `translateX(${shift})`,
  }
})

const numberFormat = new Intl.NumberFormat('fr-FR')
const formatCount = (count: number, singular: string, plural = `${singular}s`) =>
  `${numberFormat.format(count)} ${count > 1 ? plural : singular}`

function heightOf(visitors: number): string {
  return `${(visitors / peakVisitors.value) * 100}%`
}

/** A tap shows the bar's tooltip on touch screens; a second tap hides it. */
function toggle(index: number) {
  hoveredIndex.value = hoveredIndex.value === index ? null : index
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
      <h3 class="text-[14px] font-semibold text-fg-1 m-0">{{ title }}</h3>
      <p v-if="peak" class="text-[12.5px] text-fg-3 m-0">
        {{ peakLabel }} : <strong class="text-fg-2">{{ peak.longLabel }}</strong>, {{ formatCount(peak.visitors, 'personne') }}
      </p>
    </div>
    <p class="text-[12px] text-fg-3 m-0 mb-10">Passez la souris sur une barre (ou touchez-la) pour voir le nombre de personnes.</p>

    <div class="relative" @mouseleave="hoveredIndex = null">
      <div class="flex items-end h-[130px] gap-[2px] border-b border-line" aria-hidden="true">
        <div
          v-for="(bar, index) in bars"
          :key="bar.key"
          class="flex-1 h-full flex items-end cursor-pointer"
          @mouseenter="hoveredIndex = index"
          @click="toggle(index)"
        >
          <div
            class="w-full rounded-t-[4px] bg-nova-teal dark:bg-nova-teal-300 transition-opacity duration-nova"
            :class="{ 'opacity-40': hoveredIndex !== null && hoveredIndex !== index }"
            :style="{ height: heightOf(bar.visitors), minHeight: bar.visitors ? '2px' : '0' }"
          />
        </div>
      </div>

      <div
        v-if="hovered"
        class="absolute z-10 pointer-events-none rounded-md bg-nova-navy text-white px-3 py-2 shadow-nova-sm whitespace-nowrap"
        :style="tooltipPosition"
        role="status"
      >
        <div class="flex items-baseline gap-1.5">
          <span class="text-[20px] font-bold leading-none tabular-nums">{{ numberFormat.format(hovered.visitors) }}</span>
          <span class="text-[12.5px]">{{ hovered.visitors > 1 ? 'personnes' : 'personne' }}</span>
        </div>
        <div class="text-[11.5px] opacity-80 mt-1">
          {{ hovered.longLabel }} · {{ formatCount(hovered.pageviews, 'page vue', 'pages vues') }}
        </div>
      </div>
    </div>

    <div class="flex justify-between text-[11.5px] text-fg-3 mt-1 tabular-nums" aria-hidden="true">
      <span v-for="bar in axisBars" :key="bar.key">{{ bar.axisLabel }}</span>
    </div>

    <table class="sr-only">
      <caption>{{ title }}</caption>
      <thead><tr><th>Période</th><th>Personnes</th><th>Pages vues</th></tr></thead>
      <tbody>
        <tr v-for="bar in bars" :key="bar.key">
          <td>{{ bar.longLabel }}</td><td>{{ bar.visitors }}</td><td>{{ bar.pageviews }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
