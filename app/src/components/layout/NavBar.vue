<script setup lang="ts">
import { ref, computed, onMounted, watch, useTemplateRef } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useElementBounding, useElementSize, useMediaQuery, useWindowScroll, useWindowSize } from '@vueuse/core'
import { useNav } from '@/composables/useEditable'
import { isNavOverDarkHero } from '@/composables/useNavSurface'
import { prefersReducedMotion } from '@/lib/gsap'
import { SITE_NAME } from '@/lib/seo'
import {
  INITIAL_SCROLL_DIRECTION,
  capsuleShift,
  compassAngle,
  shouldFoldNav,
  trackScrollDirection,
} from '@/lib/navScroll'
import NIcon from '@/components/base/NIcon.vue'
import NButton from '@/components/base/NButton.vue'
import ThemeToggle from '@/components/base/ThemeToggle.vue'
import LanguageSwitcher from '@/components/base/LanguageSwitcher.vue'
import { useI18n } from '@/i18n'
import LogoNova from '@/components/base/LogoNova.vue'
import LogoCompass from '@/components/base/LogoCompass.vue'

// Every CMS link, the logo and the CTA fit inside the floating pill from this width;
// below it the links move to the dropdown menu.
const FULL_NAV_QUERY = '(min-width: 1260px)'
// Over a dark hero the pill stays see-through until most of the hero has scrolled by.
const SEE_THROUGH_SCROLL_RATIO = 0.6

const { t, localePath } = useI18n()
const { items: navItems, loaded: navLoaded, load: loadNav } = useNav()
onMounted(loadNav)
// The CMS links (written with French paths), or the static fallback while they
// load or if the API is down, pointing at the current language's pages. The code
// renames some of them ("Nos projets") and adds its own pages before Contact.
const CONTACT_PATH = '/contact'
const NAV_ITEMS = computed(() => {
  const { fallback, labels, added } = t.value.nav
  const links = (navLoaded.value && navItems.value.length ? navItems.value : fallback).map(({ label, path }) => ({
    label: labels[path] ?? label,
    path,
  }))
  const missing = added.filter(({ path }) => !links.some((link) => link.path === path))
  const contactIndex = links.findIndex(({ path }) => path === CONTACT_PATH)
  const insertAt = contactIndex === -1 ? links.length : contactIndex
  return [...links.slice(0, insertAt), ...missing, ...links.slice(insertAt)].map(({ label, path }) => ({
    label,
    path: localePath(path),
  }))
})

const route = useRoute()
const isFullNav = useMediaQuery(FULL_NAV_QUERY)
const { y } = useWindowScroll()
const { height } = useWindowSize()
const open = ref(false)

const scrollDirection = ref(INITIAL_SCROLL_DIRECTION)
const hasKeyboardFocus = ref(false)
const isOpenedByReader = ref(false)
const capsule = useTemplateRef<HTMLElement>('capsule')
const { width: capsuleWidth } = useElementSize(capsule, undefined, { box: 'border-box' })
// The header spans the page without its scrollbar, and is re-measured when one appears.
const header = useTemplateRef<HTMLElement>('header')
const bar = useTemplateRef<HTMLElement>('bar')
const { right: pageRight } = useElementBounding(header)
const { right: barRight } = useElementBounding(bar)
const capsuleOffset = computed(() => capsuleShift(pageRight.value, barRight.value))

watch(y, (scrollY) => (scrollDirection.value = trackScrollDirection(scrollDirection.value, scrollY)))
// Every confirmed step downwards (a new direction object) folds a capsule the reader opened.
watch(scrollDirection, ({ isScrollingUp }) => {
  if (!isScrollingUp) isOpenedByReader.value = false
})
watch(
  () => route.fullPath,
  () => {
    open.value = false
    isOpenedByReader.value = false
  },
)

const isFolded = computed(() =>
  shouldFoldNav({
    scrollY: y.value,
    isScrollingUp: scrollDirection.value.isScrollingUp,
    hasKeyboardFocus: hasKeyboardFocus.value,
    isOpenedByReader: isOpenedByReader.value || open.value,
  }),
)
// The folded capsule is always solid so the page title stays readable over the hero.
const isSeeThrough = computed(
  () =>
    isNavOverDarkHero.value && !open.value && !isFolded.value && y.value < height.value * SEE_THROUGH_SCROLL_RATIO,
)
const angle = computed(() => (prefersReducedMotion ? 0 : compassAngle(y.value)))
const pageTitle = computed(() => {
  const navLabel = NAV_ITEMS.value.find((item) => isActive(item.path))?.label
  const seoTitle = route.meta.seoPage && t.value.seo.pages[route.meta.seoPage].title
  return navLabel || seoTitle || SITE_NAME
})

function isActive(path: string) {
  return path === localePath('/') ? route.path === path : route.path.startsWith(path)
}

// Only keyboard focus keeps the bar open: a mouse click leaves focus on the clicked
// link, and that must not stop the bar from folding on the next scroll.
function onFocusIn(event: FocusEvent) {
  hasKeyboardFocus.value = (event.target as Element).matches(':focus-visible')
}

function onFocusOut(event: FocusEvent) {
  const header = event.currentTarget as HTMLElement
  if (!header.contains(event.relatedTarget as Node | null)) hasKeyboardFocus.value = false
}
</script>

<template>
  <header
    ref="header"
    class="sticky top-0 z-50 h-[var(--nav-h)] px-3 tab:px-5 flex items-center"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <div class="relative w-full max-w-[1200px] mx-auto">
      <div
        ref="bar"
        class="nav-bar relative h-[52px] tab:h-[58px]"
        :class="{ 'is-folded': isFolded }"
        :style="{ '--capsule-width': `${capsuleWidth}px`, '--capsule-shift': `${capsuleOffset}px` }"
      >
        <span
          class="nav-shape absolute inset-y-0 left-0 rounded-full border backdrop-blur-[14px]"
          :class="
            isSeeThrough
              ? 'bg-nova-navy-900/45 border-white/15'
              : 'bg-nova-navy-900/90 border-white/10 shadow-nova-lg'
          "
          aria-hidden="true"
        />

        <div class="nav-full relative h-full flex items-center gap-6 pl-5 tab:pl-6 pr-1.5">
          <RouterLink :to="localePath('/')" class="inline-flex shrink-0">
            <LogoNova variant="white" :mark-angle="angle" class="block w-[70px] tab:w-[82px]" />
          </RouterLink>

          <nav v-if="isFullNav" class="ml-auto flex gap-[22px]" :aria-label="t.nav.mainNavigation">
            <RouterLink
              v-for="(item, index) in NAV_ITEMS"
              :key="item.path"
              :to="item.path"
              class="nav-link whitespace-nowrap font-sans text-[11.5px] font-medium tracking-[0.12em] uppercase no-underline pb-1 border-b-2"
              :class="isActive(item.path) ? 'text-white border-nova-lime' : 'text-fg-on-dark-2 border-transparent hover:text-white'"
              :style="{ '--stagger-index': index }"
            >{{ item.label }}</RouterLink>
          </nav>

          <div v-if="isFullNav" class="flex gap-2.5 items-center">
            <LanguageSwitcher on-dark />
            <ThemeToggle on-dark />
            <NButton variant="accent" size="sm" to="/contact" class="!rounded-full !px-5 !py-3">{{ t.common.requestQuote }}</NButton>
          </div>

          <button
            v-else
            type="button"
            class="ml-auto w-11 h-11 rounded-full border border-white/20 bg-white/10 text-white cursor-pointer grid place-items-center"
            :aria-label="open ? t.nav.closeMenu : t.nav.openMenu"
            :aria-expanded="open"
            @click="open = !open"
          >
            <NIcon :name="open ? 'x' : 'menu'" :size="20" />
          </button>
        </div>

        <!-- Pointer and touch shortcut only: keyboard and screen-reader users keep the full bar above. -->
        <button
          ref="capsule"
          type="button"
          class="nav-capsule absolute inset-y-0 flex items-center gap-2 pl-2 pr-4 border-0 bg-transparent text-white cursor-pointer whitespace-nowrap"
          tabindex="-1"
          aria-hidden="true"
          @click="isOpenedByReader = true"
        >
          <LogoCompass :angle="angle" class="block w-8 h-8 tab:w-9 tab:h-9 text-white" />
          <span class="font-sans text-[11px] font-semibold tracking-[0.12em] uppercase">{{ pageTitle }}</span>
        </button>
      </div>

      <div
        v-if="!isFullNav && open"
        class="absolute inset-x-0 top-[calc(100%+8px)] rounded-[22px] border border-white/10 bg-nova-navy-900/95 backdrop-blur-[14px] shadow-nova-lg px-5 pt-2 pb-5 flex flex-col"
      >
        <RouterLink
          v-for="item in NAV_ITEMS"
          :key="item.path"
          :to="item.path"
          class="font-sans text-[13px] font-semibold tracking-widest uppercase py-3 px-1 no-underline border-b border-white/10"
          :class="isActive(item.path) ? 'text-nova-lime' : 'text-fg-on-dark-2'"
          @click="open = false"
        >{{ item.label }}</RouterLink>
        <div class="flex gap-2.5 mt-4 items-center">
          <LanguageSwitcher on-dark class="!w-11 !h-11 shrink-0" />
          <ThemeToggle on-dark class="!w-11 !h-11 shrink-0" />
          <NButton variant="accent" block to="/contact" class="!rounded-full" @click="open = false">{{ t.common.requestQuote }}</NButton>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
/* "Boussole repliable": one shape morphs between the full bar and the capsule docked
   on the right, away from the text, while their contents cross-fade, so folding looks
   the same every time. */
.nav-bar {
  --fold-duration: 480ms;
  --fade-out: 160ms;
}

.nav-shape {
  width: 100%;
  transition:
    left var(--fold-duration) var(--ease-nova),
    width var(--fold-duration) var(--ease-nova),
    background-color var(--duration-nova-slow) var(--ease-nova),
    border-color var(--duration-nova-slow) var(--ease-nova),
    box-shadow var(--duration-nova-slow) var(--ease-nova);
}
.is-folded .nav-shape {
  left: calc(100% + var(--capsule-shift) - var(--capsule-width));
  width: var(--capsule-width);
}

/* Unfold: the shape widens first, then the bar's content fades back in. */
.nav-full {
  transition: opacity var(--duration-nova) var(--ease-nova) 200ms;
}
.is-folded .nav-full {
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--fade-out) var(--ease-nova);
}

.nav-link {
  transition:
    color var(--duration-nova) var(--ease-nova),
    border-color var(--duration-nova) var(--ease-nova),
    opacity 300ms var(--ease-nova) calc(200ms + var(--stagger-index) * 30ms),
    translate 300ms var(--ease-nova) calc(200ms + var(--stagger-index) * 30ms);
}
.is-folded .nav-link {
  opacity: 0;
  translate: 0 -6px;
  transition-delay: 0s;
}

/* Fold: the bar's content fades out, the shape slides into the right corner, then the
   capsule appears. */
.nav-capsule {
  right: calc(-1 * var(--capsule-shift));
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--fade-out) var(--ease-nova);
}
.is-folded .nav-capsule {
  opacity: 1;
  pointer-events: auto;
  transition: opacity var(--duration-nova) var(--ease-nova) 260ms;
}

@media (prefers-reduced-motion: reduce) {
  .nav-bar,
  .nav-bar * {
    transition: none !important;
  }
}
</style>
