import { describe, expect, it } from 'vitest'
import { messagesFor } from '@/i18n'
import { LOCALES } from '@/i18n/locales'
import {
  DEFAULT_OG_IMAGE,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  absoluteUrl,
  blogPostingJsonLd,
  breadcrumbJsonLd,
  metaDescription,
  organizationJsonLd,
  pageTitle,
  sharedImageUrl,
} from './seo'

describe('pageTitle', () => {
  it('adds the brand to a page title', () => {
    expect(pageTitle('Contact', 'Agence')).toBe('Contact | Nova Graphik Visu')
  })

  it('uses the brand and its tagline on the home page', () => {
    expect(pageTitle('', 'Agence')).toBe('Nova Graphik Visu | Agence')
  })

  it('leaves the brand out of a title it would make too long', () => {
    const title = 'Réseaux sociaux : la cohérence qui fait grandir votre marque'
    expect(pageTitle(title, 'Agence')).toBe(title)
  })
})

describe('sharedImageUrl', () => {
  it("gives the site's own images their domain", () => {
    expect(sharedImageUrl('/assets/blog/affiche.jpg?ar=1410-2000')).toBe(absoluteUrl('/assets/blog/affiche.jpg?ar=1410-2000'))
  })

  it('keeps a full address and falls back to the brand image', () => {
    expect(sharedImageUrl('https://cdn.example/photo.jpg')).toBe('https://cdn.example/photo.jpg')
    expect(sharedImageUrl('')).toBe(DEFAULT_OG_IMAGE)
    expect(sharedImageUrl(undefined)).toBe(DEFAULT_OG_IMAGE)
  })
})

describe('metaDescription', () => {
  it('keeps a short text, on one line', () => {
    expect(metaDescription(' Une ligne\n\npuis une autre. ')).toBe('Une ligne puis une autre.')
  })

  it('cuts a long text between two words', () => {
    const description = metaDescription('identité visuelle, '.repeat(20))
    expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
    expect(description).toMatch(/(identité|visuelle)…$/)
  })

  it('cuts a text without spaces', () => {
    expect(metaDescription('a'.repeat(300))).toHaveLength(MAX_DESCRIPTION_LENGTH)
  })
})

describe.each(LOCALES)('page texts in "%s"', (locale) => {
  const { seo } = messagesFor(locale)

  it('fit in search results', () => {
    const tooLong = Object.entries(seo.pages).filter(
      ([, { title, description }]) =>
        pageTitle(title, seo.homeTitle).length > MAX_TITLE_LENGTH || description.length > MAX_DESCRIPTION_LENGTH,
    )
    expect(tooLong).toEqual([])
    expect(seo.defaultDescription.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH)
  })

  it('give every page its own title', () => {
    const titles = Object.values(seo.pages).map(({ title }) => title)
    expect(new Set(titles).size).toBe(titles.length)
  })
})

describe('structured data', () => {
  it('splits the location into city and country', () => {
    expect(organizationJsonLd({ description: '', location: 'Lomé, Togo' }).address).toEqual({
      '@type': 'PostalAddress',
      addressLocality: 'Lomé',
      addressCountry: 'Togo',
    })
  })

  it('leaves out an unknown publication date', () => {
    const article = { title: 'Titre', description: '', path: '/blogs/titre', language: 'fr', datePublished: '' }
    expect(blogPostingJsonLd(article)).not.toHaveProperty('datePublished')
  })

  it('numbers the breadcrumb from the home page', () => {
    const { itemListElement } = breadcrumbJsonLd([
      { name: 'Accueil', path: '/' },
      { name: 'Blog', path: '/blogs' },
    ])
    expect(itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: absoluteUrl('/blogs') },
    ])
  })
})
