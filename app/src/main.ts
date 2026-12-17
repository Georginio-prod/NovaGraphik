import './assets/css/main.css'

import { createApp } from 'vue'
import { createHead } from '@unhead/vue/client'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'
import { vReveal } from './directives/reveal'
import { vEnter } from './directives/enter'
import { ScrollTrigger } from './lib/gsap'
import { initTheme } from './composables/useTheme'
import { router } from './router'
import { initAnalytics, captureError } from './lib/analytics'

initTheme()
initAnalytics()

// Take scroll control away from the browser: native "auto" restoration + scroll
// anchoring re-position the viewport when a route renders synchronously (e.g.
// pages hydrated from cache), which overrides scrollBehavior and leaves the user
// part-way down the new page. With "manual", scrollBehavior is the single source.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

const app = createApp(App)
const head = createHead()

app.use(head)
app.use(router)
app.use(ui)
app.directive('reveal', vReveal)
app.directive('enter', vEnter)

// Setting a handler replaces Vue's own console logging, so keep it.
app.config.errorHandler = (error, _instance, info) => {
  console.error(error)
  captureError(error, { vue_error_info: info })
}

app.mount('#app')

// Fade out the boot splash once the app has mounted (next frame, so the first
// paint of real content is ready underneath).
requestAnimationFrame(() => {
  const boot = document.getElementById('boot-loader')
  if (!boot) return
  boot.classList.add('is-hiding')
  setTimeout(() => boot.remove(), 500)
})

// Late-loading assets (fonts, images) change layout; refresh trigger positions
// after full load so below-the-fold reveals stay accurate.
window.addEventListener('load', () => ScrollTrigger.refresh())

// Warm the lazy route chunks during idle time so the first click to another
// public page is instant (no on-demand chunk fetch latency).
const prefetchRoutes = () => {
  void import('./pages/PortfolioPage.vue')
  void import('./pages/ProjectPage.vue')
  void import('./pages/BlogPage.vue')
  void import('./pages/PromotionPage.vue')
  void import('./pages/PromotionDetailPage.vue')
  void import('./pages/ContactPage.vue')
  void import('./pages/PartnersPage.vue')
  void import('./pages/PricingPage.vue')
  void import('./pages/MemberPage.vue')
}
if ('requestIdleCallback' in window) {
  ;(window as Window & { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(prefetchRoutes)
} else {
  setTimeout(prefetchRoutes, 1500)
}
