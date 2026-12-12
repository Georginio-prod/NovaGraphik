<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { useMediaQuery, useWindowScroll, useWindowSize } from '@vueuse/core'
import { useNav } from '@/composables/useEditable'
import { isNavOverDarkHero } from '@/composables/useNavSurface'
import NIcon from '@/components/base/NIcon.vue'
import NButton from '@/components/base/NButton.vue'
import ThemeToggle from '@/components/base/ThemeToggle.vue'
import LogoNova from '@/components/base/LogoNova.vue'

// Static fallback used while the live nav loads (and if the API is down).
const FALLBACK_NAV: { label: string; path: string }[] = [
  { label: 'Accueil', path: '/' },
  { label: 'Portfolios', path: '/portfolios' },
  { label: 'Blogs', path: '/blogs' },
  { label: 'Promotions', path: '/promotions' },
  { label: 'Contact', path: '/contact' },
  { label: 'Partenaires', path: '/partenaires' },
  { label: 'Grille tarifaire', path: '/grille-tarifaire' },
]
// Every CMS link, the logo and the CTA fit inside the floating pill from this width;
// below it the links move to the dropdown menu.
const FULL_NAV_QUERY = '(min-width: 1140px)'
// Over a dark hero the pill stays see-through until most of the hero has scrolled by.
const SEE_THROUGH_SCROLL_RATIO = 0.6

const { items: navItems, loaded: navLoaded, load: loadNav } = useNav()
onMounted(loadNav)
const NAV_ITEMS = computed<{ label: string; path: string }[]>(() =>
  navLoaded.value && navItems.value.length ? navItems.value : FALLBACK_NAV,
)

const route = useRoute()
const isFullNav = useMediaQuery(FULL_NAV_QUERY)
const { y } = useWindowScroll()
const { height } = useWindowSize()
const open = ref(false)
watch(() => route.fullPath, () => (open.value = false))

const isSeeThrough = computed(
  () => isNavOverDarkHero.value && !open.value && y.value < height.value * SEE_THROUGH_SCROLL_RATIO,
)

function isActive(path: string) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path)
}
</script>

<template>
  <header class="sticky top-0 z-50 h-[var(--nav-h)] px-3 tab:px-5 flex items-center">
    <div class="relative w-full max-w-[1200px] mx-auto">
      <div
        class="flex items-center gap-6 h-[52px] tab:h-[58px] pl-5 tab:pl-6 pr-1.5 rounded-full border backdrop-blur-[14px] transition-[background-color,border-color,box-shadow] duration-nova-slow ease-nova"
        :class="
          isSeeThrough
            ? 'bg-nova-navy-900/45 border-white/15'
            : 'bg-nova-navy-900/90 border-white/10 shadow-nova-lg'
        "
      >
        <RouterLink to="/" class="inline-flex shrink-0">
          <LogoNova variant="white" entrance interactive class="block w-[70px] tab:w-[82px]" />
        </RouterLink>

        <nav v-if="isFullNav" class="ml-auto flex gap-[22px]" aria-label="Navigation principale">
          <RouterLink
            v-for="item in NAV_ITEMS"
            :key="item.path"
            :to="item.path"
            class="font-sans text-[11.5px] font-medium tracking-[0.12em] uppercase no-underline pb-1 border-b-2 transition-[color,border-color] duration-nova"
            :class="isActive(item.path) ? 'text-white border-nova-lime' : 'text-fg-on-dark-2 border-transparent hover:text-white'"
          >{{ item.label }}</RouterLink>
        </nav>

        <div v-if="isFullNav" class="flex gap-2.5 items-center">
          <ThemeToggle on-dark />
          <NButton v-magnetic variant="accent" size="sm" to="/contact" class="!rounded-full !px-5 !py-3">Demander un devis</NButton>
        </div>

        <button
          v-else
          type="button"
          class="ml-auto w-11 h-11 rounded-full border border-white/20 bg-white/10 text-white cursor-pointer grid place-items-center"
          :aria-label="open ? 'Fermer le menu' : 'Ouvrir le menu'"
          :aria-expanded="open"
          @click="open = !open"
        >
          <NIcon :name="open ? 'x' : 'menu'" :size="20" />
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
          <ThemeToggle on-dark class="!w-11 !h-11 shrink-0" />
          <NButton variant="accent" block to="/contact" class="!rounded-full" @click="open = false">Demander un devis</NButton>
        </div>
      </div>
    </div>
  </header>
</template>
