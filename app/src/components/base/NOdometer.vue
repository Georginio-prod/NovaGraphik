<script setup lang="ts">
import { computed } from 'vue'
import { toOdometerCells } from '@/lib/odometer'

// A formatted number whose digits roll to their new value, like a meter.
// Purely visual: give screen readers the value elsewhere.
const props = defineProps<{ text: string }>()

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
// Digits further left start a touch later, so the change reads left to right.
const STAGGER_MS = 28

const cells = computed(() => toOdometerCells(props.text))

const rollStyle = (digit: number, index: number) => ({
  transform: `translateY(${-digit * 10}%)`,
  transitionDelay: `${index * STAGGER_MS}ms`,
})
</script>

<template>
  <TransitionGroup
    tag="span"
    aria-hidden="true"
    class="relative inline-flex whitespace-pre tabular-nums lining-nums"
    move-class="transition-transform duration-500 ease-nova-out"
    enter-active-class="transition duration-500 ease-nova-out"
    leave-active-class="absolute transition duration-200 ease-nova"
    enter-from-class="opacity-0 -translate-y-[0.35em]"
    leave-to-class="opacity-0 translate-y-[0.35em]"
  >
    <span v-for="(cell, index) in cells" :key="cell.key" class="odometer-cell relative inline-block">
      <template v-if="cell.digit === null">{{ cell.char }}</template>
      <template v-else>
        <span class="invisible">{{ cell.char }}</span>
        <span
          class="absolute inset-x-0 top-0 flex flex-col transition-transform duration-700 ease-nova-out motion-reduce:transition-none"
          :style="rollStyle(cell.digit, index)"
        >
          <span v-for="digit in DIGITS" :key="digit">{{ digit }}</span>
        </span>
      </template>
    </span>
  </TransitionGroup>
</template>

<style scoped>
/* Only the current digit shows; neighbours fade at the edges while rolling. */
.odometer-cell {
  clip-path: inset(0);
  mask-image: linear-gradient(transparent, #000 18%, #000 82%, transparent);
}
</style>
