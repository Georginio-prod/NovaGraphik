import { describe, expect, it, vi } from 'vitest'

// The site's router lives on the browser history: give it an in-memory one.
vi.mock('vue-router', async (importOriginal) => {
  const vueRouter = await importOriginal<typeof import('vue-router')>()
  return { ...vueRouter, createWebHistory: vueRouter.createMemoryHistory }
})

const { router } = await import('./router')

describe('unknown addresses', () => {
  it.each(['/adresse-inconnue', '/dossier/adresse/inconnue', '/portfolio', '/enseigne'])('%s shows the 404 page', (path) => {
    const { name, meta } = router.resolve(path)
    expect(name).toBe('not-found')
    expect(meta).toMatchObject({ locale: 'fr', noindex: true })
  })

  it.each(['/en/nowhere', '/en/some/where'])('%s shows it in English', (path) => {
    const { name, meta } = router.resolve(path)
    expect(name).toBe('not-found-en')
    expect(meta).toMatchObject({ locale: 'en', noindex: true })
  })
})

describe('known addresses', () => {
  it.each([
    ['/', 'home'],
    ['/en', 'home-en'],
    ['/grille-tarifaire', 'tarifs'],
    ['/en/pricing', 'tarifs-en'],
    ['/blogs/joyeux-noel-2026', 'article'],
    ['/espace-nova', 'dashboard'],
  ])('%s keeps its page', (path, name) => {
    expect(router.resolve(path).name).toBe(name)
  })
})
