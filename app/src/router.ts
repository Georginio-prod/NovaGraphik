import { createRouter, createWebHistory, type RouteComponent, type RouteRecordRaw } from 'vue-router'
import { useDashboardAccess } from './composables/useDashboardAccess'
import { DASHBOARD_LOGIN_PATH, DASHBOARD_PATH, DASHBOARD_WELCOME_PATH } from './lib/dashboardPaths'
import { startLoading, doneLoading } from './composables/useLoadingBar'
import { ScrollTrigger } from './lib/gsap'
import { setLocale, type Messages } from './i18n'
import { DEFAULT_LOCALE, LOCALES, localeFromPath, localePath, type Locale } from './i18n/locales'

export type SeoPage = keyof Messages['seo']['pages']

declare module 'vue-router' {
  interface RouteMeta {
    locale?: Locale
    /** Default <title>/description of the page (applied in App.vue). Dynamic pages override it once loaded. */
    seoPage?: SeoPage
    noindex?: boolean
    /** Back-office layout: no public navbar or footer. */
    bare?: boolean
    requiresAdmin?: boolean
  }
}

interface PublicPage {
  name: string
  /** French path; the English one is derived from it (see i18n/locales). */
  path: string
  component: () => Promise<RouteComponent>
  seoPage?: SeoPage
  noindex?: boolean
}

const PUBLIC_PAGES: PublicPage[] = [
  { name: 'home', path: '/', component: () => import('./pages/HomePage.vue'), seoPage: 'home' },
  { name: 'portfolios', path: '/portfolios', component: () => import('./pages/PortfolioPage.vue'), seoPage: 'portfolios' },
  { name: 'blogs', path: '/blogs', component: () => import('./pages/BlogPage.vue'), seoPage: 'blogs' },
  { name: 'promotions', path: '/promotions', component: () => import('./pages/PromotionPage.vue'), seoPage: 'promotions' },
  { name: 'promotion', path: '/promotions/:slug', component: () => import('./pages/PromotionDetailPage.vue') },
  { name: 'article', path: '/blogs/:slug', component: () => import('./pages/BlogArticlePage.vue') },
  { name: 'contact', path: '/contact', component: () => import('./pages/ContactPage.vue'), seoPage: 'contact' },
  { name: 'partenaires', path: '/partenaires', component: () => import('./pages/PartnersPage.vue'), seoPage: 'partners' },
  { name: 'tarifs', path: '/grille-tarifaire', component: () => import('./pages/PricingPage.vue'), seoPage: 'pricing' },
  { name: 'location', path: '/location', component: () => import('./pages/RentalPage.vue'), seoPage: 'rental' },
  { name: 'vtc', path: '/site-web-vtc', component: () => import('./pages/VtcPage.vue'), seoPage: 'vtc' },
  { name: 'faq', path: '/faq', component: () => import('./pages/FaqPage.vue'), seoPage: 'faq' },
  { name: 'confidentialite', path: '/politique-de-confidentialite', component: () => import('./pages/PrivacyPolicyPage.vue'), seoPage: 'privacy' },
  { name: 'member', path: '/equipe/:slug', component: () => import('./pages/MemberPage.vue') },
  { name: 'project', path: '/portfolio/:slug', component: () => import('./pages/ProjectPage.vue') },
  // Any other address. The router ranks this pattern last, wherever it is listed.
  { name: 'not-found', path: '/:pathMatch(.*)*', component: () => import('./pages/NotFoundPage.vue'), seoPage: 'notFound', noindex: true },
]

// Every public page exists once per language: /grille-tarifaire and /en/pricing.
const publicRoutes: RouteRecordRaw[] = LOCALES.flatMap((locale) =>
  PUBLIC_PAGES.map(({ name, path, component, seoPage, noindex }) => ({
    name: locale === DEFAULT_LOCALE ? name : `${name}-${locale}`,
    path: localePath(path, locale),
    component,
    meta: { locale, seoPage, noindex },
  })),
)

const adminRoutes: RouteRecordRaw[] = [
  { path: DASHBOARD_LOGIN_PATH, name: 'login', component: () => import('./pages/LoginPage.vue'), meta: { bare: true, noindex: true } },
  {
    path: DASHBOARD_WELCOME_PATH,
    name: 'welcome',
    component: () => import('./pages/WelcomePage.vue'),
    meta: { bare: true, noindex: true },
  },
  {
    path: DASHBOARD_PATH,
    component: () => import('./pages/dashboard/DashboardLayout.vue'),
    meta: { bare: true, requiresAdmin: true, noindex: true },
    children: [
      { path: '', name: 'dashboard', component: () => import('./pages/dashboard/DashboardOverview.vue') },
      { path: 'pages', name: 'dash-pages', component: () => import('./pages/dashboard/DashboardPages.vue') },
      { path: 'services', name: 'dash-services', component: () => import('./pages/dashboard/DashboardServices.vue') },
      { path: 'portfolio', name: 'dash-portfolio', component: () => import('./pages/dashboard/DashboardPortfolio.vue') },
      { path: 'team', name: 'dash-team', component: () => import('./pages/dashboard/DashboardTeam.vue') },
      { path: 'blogs', name: 'dash-blogs', component: () => import('./pages/dashboard/DashboardArticles.vue') },
      { path: 'promotions', name: 'dash-promotions', component: () => import('./pages/dashboard/DashboardPromotions.vue') },
      { path: 'commandes', name: 'dash-commandes', component: () => import('./pages/dashboard/DashboardOrders.vue') },
      { path: 'partenaires', name: 'dash-partenaires', component: () => import('./pages/dashboard/DashboardPartners.vue') },
      { path: 'tarifs', name: 'dash-tarifs', component: () => import('./pages/dashboard/DashboardPricing.vue') },
      { path: 'faq', name: 'dash-faq', component: () => import('./pages/dashboard/DashboardFaq.vue') },
      { path: 'avis', name: 'dash-avis', component: () => import('./pages/dashboard/DashboardReviews.vue') },
      { path: 'retours', name: 'dash-retours', component: () => import('./pages/dashboard/DashboardFeedback.vue') },
      { path: 'navigation', name: 'dash-navigation', component: () => import('./pages/dashboard/DashboardNavigation.vue') },
      { path: 'footer', name: 'dash-footer', component: () => import('./pages/dashboard/DashboardFooter.vue') },
      { path: 'settings', name: 'dash-settings', component: () => import('./pages/dashboard/DashboardSettings.vue') },
      { path: 'acces', name: 'dash-acces', component: () => import('./pages/dashboard/DashboardAccess.vue') },
    ],
  },
]

export const router = createRouter({
  history: createWebHistory(),
  routes: [...publicRoutes, ...adminRoutes],
  scrollBehavior(to, from, savedPosition) {
    // Anchor links (e.g. /#equipe) scroll to the target. The element may render
    // after async content loads, so poll briefly until it exists. Coming from
    // another page, wait two frames too: the new page's height must settle first,
    // or the browser trimming the old scroll position cuts the smooth scroll short.
    // The target stops just below the sticky navigation bar, not under it.
    if (to.hash) {
      return new Promise((resolve) => {
        let tries = 0
        const navHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0
        const scrollToAnchor = () => resolve({ el: to.hash, top: navHeight, behavior: 'smooth' })
        const tryScroll = () => {
          if (document.querySelector(to.hash) || tries++ > 20) {
            if (to.path === from.path) scrollToAnchor()
            else requestAnimationFrame(() => requestAnimationFrame(scrollToAnchor))
          } else {
            setTimeout(tryScroll, 60)
          }
        }
        tryScroll()
      })
    }
    // Back/forward: restore where the user was. Otherwise go to the top — but
    // wait two frames so a synchronously-rendered page (and any scroll-anchoring
    // it triggers) has settled, then our scroll is the last word, not the first.
    const target = savedPosition || { top: 0, left: 0 }
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(target)))
    })
  },
})

router.beforeEach(async (to) => {
  startLoading()
  // The language follows the URL, and is set before the page renders.
  setLocale(to.meta.locale ?? localeFromPath(to.path))

  // The dashboard is for admins who passed double authentication; the login
  // page takes everyone else through the steps they still have to do.
  if (to.meta.requiresAdmin && !(await useDashboardAccess().hasAccess())) {
    return { path: DASHBOARD_LOGIN_PATH, query: { redirect: to.fullPath } }
  }
  return true
})

// Recompute ScrollTrigger start/end positions once a new page has painted.
// Pages load content asynchronously (services, team, portfolio…), which shifts
// layout after triggers are created; without a refresh, some reveals never fire.
router.afterEach(() => {
  doneLoading()
  requestAnimationFrame(() => ScrollTrigger.refresh())
})
router.onError(doneLoading)
