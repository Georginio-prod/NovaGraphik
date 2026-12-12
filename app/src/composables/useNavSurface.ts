import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue'

// Full-bleed heroes slide under the floating navbar. The page's hero claims the
// navbar surface here so the pill can stay see-through over a dark hero and turn
// solid everywhere else (light heroes, plain pages, after scrolling).

export type HeroTone = 'dark' | 'light'

interface HeroClaim {
  owner: symbol
  tone: HeroTone
}

const heroClaim = shallowRef<HeroClaim | null>(null)

export const isNavOverDarkHero = computed(() => heroClaim.value?.tone === 'dark')

/** Declares the calling hero as the surface under the navbar while it is mounted. */
export function useHeroUnderNav(tone: () => HeroTone): void {
  const owner = Symbol('hero-under-nav')
  const claimNav = () => {
    heroClaim.value = { owner, tone: tone() }
  }

  onMounted(claimNav)
  watch(tone, claimNav)
  onBeforeUnmount(() => {
    if (heroClaim.value?.owner === owner) heroClaim.value = null
  })
}
