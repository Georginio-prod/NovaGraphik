import posthog from 'posthog-js'
import { DASHBOARD_PATH } from '@/lib/dashboardPaths'

// Visitor analytics (PostHog). Every page view, page leave (time on page +
// scroll depth), click and session replay of the public site is captured, plus
// the business events below. This module is the only place that talks to the
// PostHog SDK; without a key every function here is a no-op.
//
//   VITE_POSTHOG_KEY   — public project token (phc_…), safe in the bundle
//   VITE_POSTHOG_HOST  — ingestion host, defaults to the US cloud
const POSTHOG_KEY = (import.meta.env.VITE_POSTHOG_KEY as string) || ''
const POSTHOG_HOST = (import.meta.env.VITE_POSTHOG_HOST as string) || 'https://us.i.posthog.com'

// Events the app sends on purpose, at the moment the action has succeeded.
const BUSINESS_EVENTS = [
  'quote_request_submitted',
  'quote_estimate_shared',
  'pricing_calculator_to_quote',
  'newsletter_subscribed',
  'promotion_order_submitted',
  'language_switched',
  'admin_logged_in',
  'admin_page_published',
  'admin_settings_saved',
  'admin_order_status_updated',
  'review_submitted',
  'admin_review_published',
  'feedback_submitted',
  'admin_feedback_published',
  'admin_feedback_handled',
] as const

export type BusinessEvent = (typeof BUSINESS_EVENTS)[number]
export type EventProperties = Record<string, string | number | boolean | null>

// The owner's own admin browsing must not pollute the visitor stats, so
// everything captured automatically there is dropped. What the admin does
// (business events), who they are and the errors they hit are still sent.
const PRIVATE_PATH_PREFIX = DASHBOARD_PATH
const EVENTS_KEPT_ON_PRIVATE_PAGES = new Set<string>([...BUSINESS_EVENTS, '$identify', '$exception'])

const isPrivatePage = () => window.location.pathname.startsWith(PRIVATE_PATH_PREFIX)

const shouldDropEvent = (eventName: string) =>
  isPrivatePage() && !EVENTS_KEPT_ON_PRIVATE_PAGES.has(eventName)

// The build-time prerenderer drives the app in headless Chrome: those visits
// are not real users, and the SDK's injected scripts must not end up in the
// prerendered HTML.
const isAutomatedBrowser = () => navigator.webdriver

const isLoaded = () => posthog.__loaded

export function initAnalytics() {
  if (!POSTHOG_KEY || isAutomatedBrowser()) return

  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    // SPA-aware defaults: a $pageview on every router navigation (history
    // change) and a $pageleave with time spent and max scroll depth.
    defaults: '2026-01-30',
    person_profiles: 'always',
    session_recording: { maskAllInputs: true },
    before_send: (event) => (event && shouldDropEvent(event.event) ? null : event),
  })
}

export function track(event: BusinessEvent, properties?: EventProperties) {
  if (!isLoaded()) return
  posthog.capture(event, properties)
}

// Links this browser's events to the signed-in admin.
export function identifyUser(userId: string, email?: string) {
  if (!isLoaded()) return
  posthog.identify(userId, email ? { email } : undefined)
}

// Unlinks this browser from the admin who just signed out.
export function resetIdentity() {
  if (!isLoaded()) return
  posthog.reset()
}

export function captureError(error: unknown, properties?: EventProperties) {
  if (!isLoaded()) return
  posthog.captureException(error, properties)
}
