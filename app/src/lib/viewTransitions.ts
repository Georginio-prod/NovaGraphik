import { nextTick } from 'vue'
import { START_LOCATION, type Router } from 'vue-router'
import { prefersReducedMotion } from './gsap'

// Route changes run inside a View Transition where the browser supports it: a
// short cross-fade, and a portfolio cover morphs into the project page cover
// (both carry the same view-transition-name). Other browsers simply navigate.
//
// Back/forward and anchor navigations keep the router's own scroll restoration
// and skip the transition. Note: rendering (and requestAnimationFrame) is
// paused while a transition waits for its DOM update, so the update must not
// wait for animation frames.

export function installViewTransitions(router: Router) {
  if (prefersReducedMotion || !('startViewTransition' in document)) return

  let isHistoryNavigation = false
  // Capture phase: runs before the router's own popstate listener.
  window.addEventListener('popstate', () => { isHistoryNavigation = true }, { capture: true })

  let finishTransition: (() => void) | null = null
  const finish = () => {
    finishTransition?.()
    finishTransition = null
  }

  router.beforeResolve((to, from) => {
    const fromHistory = isHistoryNavigation
    isHistoryNavigation = false
    if (from === START_LOCATION || fromHistory || to.hash || to.path === from.path) return
    return new Promise<void>((proceed) => {
      document.startViewTransition(
        () =>
          new Promise<void>((done) => {
            finishTransition = done
            proceed()
          }),
      )
    })
  })

  router.afterEach(async (_to, _from, failure) => {
    if (!finishTransition) return
    await nextTick()
    if (!failure) window.scrollTo({ top: 0, left: 0 })
    finish()
  })
  router.onError(finish)
}
