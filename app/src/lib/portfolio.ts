import type { PortfolioItem } from './api'
import { isVideoUrl } from './media'

export interface ProjectThumbnail {
  src: string
  slug: string
  title: string
}

/** Up to `limit` visuals of the projects illustrating `serviceId`: covers first, then gallery images. */
export function serviceThumbnails(items: PortfolioItem[], serviceId: number, limit: number): ProjectThumbnail[] {
  const projects = items.filter((item) => item.service_id === serviceId)
  const covers = projects.filter((project) => project.cover_image).map((project) => thumbnail(project, project.cover_image))
  const gallery = projects.flatMap((project) =>
    (project.images || []).filter((src) => src && !isVideoUrl(src)).map((src) => thumbnail(project, src)),
  )
  return [...covers, ...gallery].slice(0, limit)
}

/** Showcase projects: the first project with a cover for each service, in portfolio order. */
export function featuredProjects(items: PortfolioItem[], limit: number): PortfolioItem[] {
  const firstPerService = items
    .filter((item) => item.cover_image)
    .reduce<Map<string, PortfolioItem>>((byService, item) => {
      const key = item.service_id == null ? `project-${item.id}` : `service-${item.service_id}`
      return byService.has(key) ? byService : new Map(byService).set(key, item)
    }, new Map())
  return [...firstPerService.values()].slice(0, limit)
}

/** Whether a project tells its story (need, answer or result). */
export function hasCaseStudy({ need, answer, result }: PortfolioItem): boolean {
  return [need, answer, result].some((text) => Boolean(text?.trim()))
}

/** Shared view-transition name, so a cover morphs into the project page. */
export function coverTransitionName(slug: string): string {
  return `cover-${slug}`
}

function thumbnail({ slug, title }: PortfolioItem, src: string): ProjectThumbnail {
  return { src, slug, title }
}
