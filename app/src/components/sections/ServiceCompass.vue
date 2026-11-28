<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { bearingOf, polarPoint, spokePoints, turnTowards, type Point } from '@/lib/compass'
import { prefersReducedMotion } from '@/lib/gsap'

// The compass rose of the Nova logo, used as the services menu: each service is
// a bearing; choosing one swings the lime needle towards it.
const props = withDefaults(defineProps<{
  directions: string[]
  active: number
  /** Names the services around the rose; small screens use a row of chips instead. */
  labelled?: boolean
}>(), {
  labelled: true,
})
const emit = defineEmits<{ select: [index: number] }>()

const VIEW_WIDTH = 900
const VIEW_HEIGHT = 600
const CENTER: Point = { x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2 }
const RING_RADIUS = 180
const LABEL_RADIUS = 236
const LABEL_GAP_PX = 12
const ALIGN_TOLERANCE = 20
const INTRO_SWING_DEGREES = 70

const count = computed(() => props.directions.length)

const spokes = computed(() =>
  props.directions.map((_, i) => {
    const isMajor = i % 2 === 0
    return spokePoints(CENTER, RING_RADIUS * (isMajor ? 1.14 : 0.9), isMajor ? 5 : 3, bearingOf(i, count.value))
  }),
)

const NEEDLE = spokePoints(CENTER, RING_RADIUS * 0.98, 11, 0)
const NEEDLE_TAIL = spokePoints(CENTER, RING_RADIUS * 0.3, 11, 180)

const labels = computed(() =>
  props.directions.map((label, i) => {
    const point = polarPoint(CENTER, LABEL_RADIUS, bearingOf(i, count.value))
    return { label, style: labelStyle(point) }
  }),
)

function labelStyle({ x, y }: Point) {
  const left = `${(x / VIEW_WIDTH) * 100}%`
  const top = `${(y / VIEW_HEIGHT) * 100}%`
  if (x > CENTER.x + ALIGN_TOLERANCE) return { left, top, transform: `translate(${LABEL_GAP_PX}px, -50%)` }
  if (x < CENTER.x - ALIGN_TOLERANCE) {
    return { left, top, transform: `translate(calc(-100% - ${LABEL_GAP_PX}px), -50%)` }
  }
  const above = y < CENTER.y
  return { left, top, transform: `translate(-50%, ${above ? 'calc(-100% - 6px)' : '6px'})` }
}

const activeBearing = computed(() => bearingOf(props.active, count.value))
const needleAngle = ref(prefersReducedMotion ? activeBearing.value : activeBearing.value - INTRO_SWING_DEGREES)

watch(activeBearing, (bearing) => {
  needleAngle.value = turnTowards(needleAngle.value, bearing)
})
onMounted(() => {
  requestAnimationFrame(() => {
    needleAngle.value = activeBearing.value
  })
})

function selectByKey(event: KeyboardEvent, index: number) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
  if (!step) return
  event.preventDefault()
  const next = (index + step + count.value) % count.value
  emit('select', next)
  ;(event.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')[next]?.focus()
}
</script>

<template>
  <div
    class="relative w-full aspect-[3/2]"
    :role="labelled ? 'radiogroup' : undefined"
    :aria-label="labelled ? 'Choisir un service' : undefined"
    :aria-hidden="!labelled"
  >
    <svg
      :viewBox="`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`"
      class="absolute inset-0 w-full h-full"
      aria-hidden="true"
    >
      <circle :cx="CENTER.x" :cy="CENTER.y" :r="RING_RADIUS" fill="none" stroke="#3f6f80" stroke-width="2" />
      <circle
        :cx="CENTER.x"
        :cy="CENTER.y"
        :r="RING_RADIUS * 0.62"
        fill="none"
        stroke="#3f6f80"
        stroke-width="1"
        stroke-dasharray="2 6"
      />
      <polygon v-for="(points, i) in spokes" :key="i" :points="points" fill="#3f6f80" />
      <g
        class="transition-transform duration-700 ease-nova motion-reduce:transition-none"
        :style="{ transform: `rotate(${needleAngle}deg)`, transformOrigin: `${CENTER.x}px ${CENTER.y}px` }"
      >
        <polygon :points="NEEDLE_TAIL" fill="#0cf25d" opacity="0.35" />
        <polygon :points="NEEDLE" fill="#0cf25d" />
      </g>
      <circle :cx="CENTER.x" :cy="CENTER.y" r="9" fill="#022c3d" stroke="#0cf25d" stroke-width="3" />
    </svg>

    <button
      v-for="(item, i) in labelled ? labels : []"
      :key="item.label"
      type="button"
      role="radio"
      :aria-checked="i === active"
      :tabindex="i === active ? 0 : -1"
      class="absolute whitespace-nowrap rounded-sm px-1.5 py-1 font-sans text-[15px] cursor-pointer bg-transparent border-0 transition-colors duration-nova focus-visible:outline-2 focus-visible:outline-nova-lime"
      :class="i === active ? 'text-nova-lime font-bold' : 'text-fg-on-dark-2 font-medium hover:text-white'"
      :style="item.style"
      @click="emit('select', i)"
      @keydown="selectByKey($event, i)"
    >{{ item.label }}</button>
  </div>
</template>
