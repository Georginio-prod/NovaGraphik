import type { Directive } from 'vue'
import { prefersReducedMotion } from '@/lib/gsap'

// "Magnetic" call to action: the element leans toward a nearby pointer and eases
// back when it moves away. Fine pointers only; skipped for reduced motion. Uses
// the standalone `translate` property so it never fights the element's own
// `transform` or Tailwind hover offsets.
const MAGNET_REACH_PX = 110
const MAGNET_PULL = 0.3

const detachers = new WeakMap<HTMLElement, () => void>()

function pullToward(el: HTMLElement, event: PointerEvent): void {
  const rect = el.getBoundingClientRect()
  const dx = event.clientX - (rect.left + rect.width / 2)
  const dy = event.clientY - (rect.top + rect.height / 2)
  const reach = MAGNET_REACH_PX + Math.max(rect.width, rect.height) / 2
  el.style.translate = Math.hypot(dx, dy) < reach ? `${dx * MAGNET_PULL}px ${dy * MAGNET_PULL}px` : ''
}

export const vMagnetic: Directive<HTMLElement> = {
  mounted(el) {
    if (prefersReducedMotion || !window.matchMedia('(pointer: fine)').matches) return

    const onPointerMove = (event: PointerEvent) => pullToward(el, event)
    const release = () => (el.style.translate = '')
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', release)
    detachers.set(el, () => {
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('mouseleave', release)
    })
  },
  unmounted(el) {
    detachers.get(el)?.()
    detachers.delete(el)
  },
}
