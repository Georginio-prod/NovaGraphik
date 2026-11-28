import { describe, expect, it } from 'vitest'
import type { PortfolioItem } from './api'
import { featuredProjects, hasCaseStudy, serviceThumbnails } from './portfolio'

function project(overrides: Partial<PortfolioItem>): PortfolioItem {
  return {
    id: 1,
    title: 'Projet',
    slug: 'projet',
    category: '',
    description: '',
    cover_image: '',
    images: [],
    external_url: '',
    service_id: null,
    client: '',
    need: '',
    answer: '',
    result: '',
    position: 0,
    visible: 1,
    ...overrides,
  }
}

describe('serviceThumbnails', () => {
  const items = [
    project({ id: 1, slug: 'a', service_id: 2, cover_image: 'a.jpg', images: ['a2.jpg', 'clip.mp4'] }),
    project({ id: 2, slug: 'b', service_id: 2, cover_image: 'b.jpg' }),
    project({ id: 3, slug: 'c', service_id: 3, cover_image: 'c.jpg' }),
  ]

  it('shows the covers of the service first, then gallery images', () => {
    expect(serviceThumbnails(items, 2, 4).map((thumb) => thumb.src)).toEqual(['a.jpg', 'b.jpg', 'a2.jpg'])
  })

  it('leaves videos out and respects the limit', () => {
    expect(serviceThumbnails(items, 2, 2).map((thumb) => thumb.src)).toEqual(['a.jpg', 'b.jpg'])
  })

  it('is empty for a service without projects', () => {
    expect(serviceThumbnails(items, 9, 4)).toEqual([])
  })
})

describe('featuredProjects', () => {
  it('keeps the first project with a cover for each service', () => {
    const items = [
      project({ id: 1, service_id: 1, cover_image: '' }),
      project({ id: 2, service_id: 1, cover_image: 'x.jpg' }),
      project({ id: 3, service_id: 1, cover_image: 'y.jpg' }),
      project({ id: 4, service_id: null, cover_image: 'z.jpg' }),
      project({ id: 5, service_id: null, cover_image: 'w.jpg' }),
    ]
    expect(featuredProjects(items, 4).map((item) => item.id)).toEqual([2, 4, 5])
  })
})

describe('hasCaseStudy', () => {
  it('is true as soon as one part of the story is written', () => {
    expect(hasCaseStudy(project({ result: 'Ventes x2' }))).toBe(true)
  })

  it('ignores blank text', () => {
    expect(hasCaseStudy(project({ need: '  ' }))).toBe(false)
  })
})
