<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { prefersReducedMotion } from '@/lib/gsap'

// The cursor becomes the Nova compass: a lime ring whose needle points where the
// pointer is heading, trailed by fading lime dots, growing over links and buttons.
// Fine pointers only, off with reduced motion, purely decorative (never takes clicks).
const FOLLOW_EASING = 0.2
const HEADING_EASING = 0.25
// Below this speed (px per frame) the needle keeps its last heading instead of jittering.
const MIN_HEADING_SPEED = 0.8
const TRAIL_LENGTH = 6
const INTERACTIVE_SELECTOR = 'a, button, [role="button"], input, select, textarea, label'
const OFFSCREEN = -100

const cursor = ref<HTMLElement | null>(null)
const needle = ref<SVGSVGElement | null>(null)
const trailDots = ref<HTMLElement[]>([])

let frame = 0
let isEnabled = false
const target = { x: OFFSCREEN, y: OFFSCREEN }
const position = { x: OFFSCREEN, y: OFFSCREEN }
let headingDeg = 0
let trail: { x: number; y: number }[] = []

function setVisible(isVisible: boolean) {
  cursor.value?.classList.toggle('is-visible', isVisible)
  trailDots.value.forEach((dot) => dot.classList.toggle('is-visible', isVisible))
}

function onMove(event: MouseEvent) {
  target.x = event.clientX
  target.y = event.clientY
  setVisible(true)
}
function onOver(event: MouseEvent) {
  const isInteractive = Boolean((event.target as HTMLElement).closest?.(INTERACTIVE_SELECTOR))
  cursor.value?.classList.toggle('is-grow', isInteractive)
}
const onLeaveWindow = () => setVisible(false)
const onDown = () => cursor.value?.classList.add('is-press')
const onUp = () => cursor.value?.classList.remove('is-press')

/** Turns by the shortest way round so the needle never spins a full circle. */
function easeAngle(currentDeg: number, targetDeg: number): number {
  const delta = ((targetDeg - currentDeg + 540) % 360) - 180
  return currentDeg + delta * HEADING_EASING
}

function render() {
  const dx = (target.x - position.x) * FOLLOW_EASING
  const dy = (target.y - position.y) * FOLLOW_EASING
  position.x += dx
  position.y += dy

  // The needle is drawn pointing up (north), hence the +90° from atan2's east origin.
  if (Math.hypot(dx, dy) > MIN_HEADING_SPEED) {
    headingDeg = easeAngle(headingDeg, (Math.atan2(dy, dx) * 180) / Math.PI + 90)
  }
  trail = [{ ...position }, ...trail].slice(0, TRAIL_LENGTH)

  if (cursor.value) cursor.value.style.transform = `translate(${position.x}px, ${position.y}px) translate(-50%, -50%)`
  if (needle.value) needle.value.style.transform = `rotate(${headingDeg}deg)`
  trailDots.value.forEach((dot, index) => {
    const point = trail[index] ?? position
    dot.style.transform = `translate(${point.x}px, ${point.y}px) translate(-50%, -50%)`
  })
  frame = requestAnimationFrame(render)
}

onMounted(() => {
  if (prefersReducedMotion || !window.matchMedia('(pointer: fine)').matches) return
  isEnabled = true
  window.addEventListener('mousemove', onMove, { passive: true })
  document.addEventListener('mouseover', onOver, { passive: true })
  document.addEventListener('mousedown', onDown, { passive: true })
  document.addEventListener('mouseup', onUp, { passive: true })
  document.documentElement.addEventListener('mouseleave', onLeaveWindow)
  render()
})
onBeforeUnmount(() => {
  if (!isEnabled) return
  cancelAnimationFrame(frame)
  window.removeEventListener('mousemove', onMove)
  document.removeEventListener('mouseover', onOver)
  document.removeEventListener('mousedown', onDown)
  document.removeEventListener('mouseup', onUp)
  document.documentElement.removeEventListener('mouseleave', onLeaveWindow)
})
</script>

<template>
  <div aria-hidden="true">
    <span
      v-for="step in TRAIL_LENGTH"
      :key="step"
      ref="trailDots"
      class="compass-cursor__trail"
      :style="{ '--trail-size': `${8 - step}px`, '--trail-opacity': `${0.55 - step * 0.08}` }"
    />
    <div ref="cursor" class="compass-cursor">
      <svg ref="needle" class="compass-cursor__needle" viewBox="0 0 24 24" focusable="false">
        <path d="M12 2.5 15 12H9z" fill="#0cf25d" />
        <path d="M12 21.5 9 12h6z" fill="#6fbfae" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.compass-cursor,
.compass-cursor__trail {
  position: fixed;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 9999;
  opacity: 0;
  will-change: transform;
}
.compass-cursor {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 9999px;
  border: 1.5px solid #0cf25d;
  background: radial-gradient(circle, rgba(12, 242, 93, 0.16), transparent 68%);
  box-shadow: 0 0 14px rgba(12, 242, 93, 0.4);
  transition:
    opacity 0.25s ease,
    width 0.2s ease,
    height 0.2s ease;
}
.compass-cursor__needle {
  width: 18px;
  height: 18px;
}
.compass-cursor__trail {
  width: var(--trail-size);
  height: var(--trail-size);
  border-radius: 9999px;
  background: #0cf25d;
  transition: opacity 0.25s ease;
}
.compass-cursor.is-visible {
  opacity: 1;
}
.compass-cursor__trail.is-visible {
  opacity: var(--trail-opacity);
}
.compass-cursor.is-grow {
  width: 48px;
  height: 48px;
}
.compass-cursor.is-press {
  width: 22px;
  height: 22px;
}
/* No custom cursor on touch screens. */
@media (pointer: coarse) {
  .compass-cursor,
  .compass-cursor__trail {
    display: none;
  }
}
</style>
