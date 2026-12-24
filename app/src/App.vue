<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted } from 'vue'
import { useRoute, RouterView } from 'vue-router'
import NavBar from '@/components/layout/NavBar.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import ThemeToggle from '@/components/base/ThemeToggle.vue'
import CompassCursor from '@/components/base/CompassCursor.vue'
import RouteProgress from '@/components/base/RouteProgress.vue'
import { useTheme } from '@/composables/useTheme'
import { useJsonLd } from '@/composables/useJsonLd'
import { useSeo } from '@/composables/useSeo'
import { useSettings } from '@/composables/useSettings'
import { useI18n } from '@/i18n'
import { isChristmasGreetingDue } from '@/lib/christmas'
import { organizationJsonLd } from '@/lib/seo'

const ChristmasGreeting = defineAsyncComponent(() => import('@/components/layout/ChristmasGreeting.vue'))

const route = useRoute()
const bare = computed(() => route.meta.bare === true)
// An article reads with the plain cursor, without the compass following it.
const isArticle = computed(() => route.name === 'article' || route.name === 'article-en')
const { t } = useI18n()
const isGreetingDue = isChristmasGreetingDue()

// Keep document class in sync when theme changes (also used by NavBar toggle).
useTheme()

// Default per-route SEO, from each route's `meta.seoPage` in the current
// language. Dynamic pages (:slug) call useSeo() themselves to override this
// once their data loads.
const pageSeo = computed(() => (route.meta.seoPage ? t.value.seo.pages[route.meta.seoPage] : undefined))
useSeo({
  title: () => pageSeo.value?.title,
  description: () => pageSeo.value?.description,
  noindex: () => route.meta.noindex,
})

// Organization structured data (JSON-LD) — helps Google build a knowledge panel.
const { settings, load: loadSettings } = useSettings()
onMounted(() => void loadSettings())
useJsonLd(() =>
  organizationJsonLd({
    description: t.value.seo.defaultDescription,
    email: settings.value.contact_email,
    phone: settings.value.contact_phone,
    location: settings.value.contact_location,
    sameAs: [
      settings.value.social_facebook,
      settings.value.social_instagram,
      settings.value.social_tiktok,
      settings.value.social_youtube,
    ],
  }),
)
</script>

<template>
  <UApp>
    <RouteProgress />
    <NavBar v-if="!bare" />
    <div v-if="bare" class="fixed top-5 right-5 z-[60]">
      <ThemeToggle />
    </div>
    <RouterView />
    <SiteFooter v-if="!bare" />
    <CompassCursor v-if="!isArticle" />
    <ChristmasGreeting v-if="isGreetingDue" />
  </UApp>
</template>
