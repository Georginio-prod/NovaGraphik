import { computed, readonly, ref, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { useIntervalFn } from '@vueuse/core'
import { prefersReducedMotion } from '@/lib/gsap'
import { wrapIndex } from '@/lib/hero'

/**
 * An index that moves to the next of `count` items every `intervalMs`, looping.
 * Any change (a tick or `goTo`) restarts the countdown, so an item picked by hand
 * stays a full interval. It stays still with a single item, with reduced motion, or
 * while `isPaused`.
 */
export function useAutoCycle(count: MaybeRefOrGetter<number>, intervalMs: number, isPaused: MaybeRefOrGetter<boolean> = false) {
  const activeIndex = ref(0)
  const total = computed(() => toValue(count))

  function goTo(index: number) {
    activeIndex.value = wrapIndex(index, total.value)
  }

  const timer = useIntervalFn(() => goTo(activeIndex.value + 1), intervalMs, { immediate: false })
  const shouldAutoplay = computed(() => total.value > 1 && !prefersReducedMotion && !toValue(isPaused))

  watch(total, () => (activeIndex.value = 0))
  watch(
    [shouldAutoplay, activeIndex],
    () => {
      timer.pause()
      if (shouldAutoplay.value) timer.resume()
    },
    { immediate: true },
  )

  return { activeIndex: readonly(activeIndex), goTo, isAutoplaying: shouldAutoplay }
}
