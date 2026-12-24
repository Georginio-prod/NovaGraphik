import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createHead } from '@unhead/vue/server'
import { createMemoryHistory, createRouter } from 'vue-router'
import NotFoundHero from './NotFoundHero.vue'
import { messagesFor, setLocale } from '@/i18n'
import { LOCALES, type Locale } from '@/i18n/locales'
import { splitAccent } from '@/lib/hero'

const CONTENTS = ['page', 'article', 'project', 'member', 'promotion'] as const

/** Changing the language also writes it on the page, which does not exist here. */
function speak(locale: Locale) {
  vi.stubGlobal('document', { documentElement: {} })
  setLocale(locale)
  vi.unstubAllGlobals()
}

async function renderHero(content: (typeof CONTENTS)[number]) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:pathMatch(.*)*', component: NotFoundHero }] })
  await router.push('/adresse-inconnue')
  const app = createSSRApp(NotFoundHero, { content })
  app.use(router).use(createHead())
  app.directive('enter', {})
  const html = await renderToString(app)
  return { html, links: [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href) }
}

describe('NotFoundHero', () => {
  afterEach(() => speak('fr'))

  it('leads home, to the projects and to the pages people look for', async () => {
    const { html, links } = await renderHero('page')
    expect(html).toContain('Cette page a perdu <em')
    expect(links).toEqual(['/', '/portfolios', '/grille-tarifaire', '/blogs', '/contact'])
  })

  it('leads back to the list the missing content belongs to', async () => {
    const wayBack = await Promise.all(CONTENTS.map(async (content) => (await renderHero(content)).links[0]))
    expect(wayBack).toEqual(['/', '/blogs', '/portfolios', '/#equipe', '/promotions'])
  })

  it('stays in English', async () => {
    speak('en')
    const { html, links } = await renderHero('article')
    expect(html).toContain('This article has lost <em')
    expect(links).toEqual(['/en/blogs', '/en', '/en/pricing', '/en/blogs', '/en/contact'])
  })
})

describe.each(LOCALES)('titles in "%s"', (locale) => {
  const { notFound } = messagesFor(locale)

  it.each(CONTENTS)('%s: the accented words are in the title', (content) => {
    expect(splitAccent(notFound[content].title, notFound.accent).accent).toBe(notFound.accent)
  })
})
