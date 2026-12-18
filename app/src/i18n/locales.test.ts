import { describe, expect, it } from 'vitest'
import { localeFromPath, localePath } from './locales'
import { dashboardPath } from '@/lib/dashboardPaths'

describe('localePath', () => {
  it('prefixes English pages and translates their first segment', () => {
    expect(localePath('/grille-tarifaire', 'en')).toBe('/en/pricing')
    expect(localePath('/politique-de-confidentialite', 'en')).toBe('/en/privacy-policy')
  })

  it('keeps content slugs as they are', () => {
    expect(localePath('/equipe/eklou-k-e-georges', 'en')).toBe('/en/team/eklou-k-e-georges')
    expect(localePath('/portfolio/pomodoro-app', 'en')).toBe('/en/portfolio/pomodoro-app')
  })

  it('maps the home page to /en and back to /', () => {
    expect(localePath('/', 'en')).toBe('/en')
    expect(localePath('/en', 'fr')).toBe('/')
  })

  it('turns an English path back into its French one', () => {
    expect(localePath('/en/pricing', 'fr')).toBe('/grille-tarifaire')
    expect(localePath('/en/team/eklou', 'fr')).toBe('/equipe/eklou')
  })

  it('leaves a path already in the requested language unchanged', () => {
    expect(localePath('/en/partners', 'en')).toBe('/en/partners')
    expect(localePath('/partenaires', 'fr')).toBe('/partenaires')
  })

  it('keeps the query and the anchor', () => {
    expect(localePath('/portfolios?cat=Logo', 'en')).toBe('/en/portfolios?cat=Logo')
    expect(localePath('/#equipe', 'en')).toBe('/en#equipe')
    expect(localePath('/en#equipe', 'fr')).toBe('/#equipe')
  })

  it('leaves external links, anchors and the back office alone', () => {
    expect(localePath('https://wa.me/228', 'en')).toBe('https://wa.me/228')
    expect(localePath('#realisations', 'en')).toBe('#realisations')
    expect(localePath(dashboardPath('pages'), 'en')).toBe(dashboardPath('pages'))
  })
})

describe('localeFromPath', () => {
  it('reads English from the /en prefix only', () => {
    expect(localeFromPath('/en')).toBe('en')
    expect(localeFromPath('/en/pricing?x=1')).toBe('en')
    expect(localeFromPath('/entreprise')).toBe('fr')
    expect(localeFromPath('/grille-tarifaire')).toBe('fr')
  })
})
