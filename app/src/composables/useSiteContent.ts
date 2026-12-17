import { ref, computed } from 'vue'
import { api, type Section } from '@/lib/api'
import { readCache, writeCache } from '@/lib/cache'
import { getLocale } from '@/i18n'
import { localizeRows } from '@/i18n/content'

export const BUILT_IN_SECTION_TYPES = ['Hero', 'Services', 'Portfolios', 'Équipe'] as const
export type BuiltInSectionType = (typeof BUILT_IN_SECTION_TYPES)[number]

const BUILT_IN_SET = new Set<string>(BUILT_IN_SECTION_TYPES)

export function isBuiltInSectionType(type: string): type is BuiltInSectionType {
  return BUILT_IN_SET.has(type)
}

// Loads the published (visible) sections for a page so the public site reflects
// dashboard edits, in the current language. Falls back gracefully to design
// defaults when a section is hidden or the API is unreachable.
export function useSiteContent(page = 'home') {
  const cacheKey = `sections:${page}`
  const rows = ref<Section[]>(readCache<Section[]>(cacheKey) ?? [])
  const sections = computed(() => localizeRows(rows.value, getLocale()))
  const byType = computed(() => new Map(sections.value.map((section) => [section.type, section])))
  const loaded = ref(false)

  async function load() {
    try {
      const data = await api.get<{ sections: Section[] }>(`/sections?page=${page}`)
      rows.value = data.sections
      writeCache(cacheKey, data.sections)
    } catch {
      // keep defaults
    } finally {
      loaded.value = true
    }
  }

  const customSections = computed(() =>
    sections.value.filter((s) => !isBuiltInSectionType(s.type)),
  )

  const has = (type: string) => !loaded.value || byType.value.has(type)
  const title = (type: string, fallback: string) => byType.value.get(type)?.title ?? fallback
  const body = (type: string, fallback: string) => byType.value.get(type)?.body ?? fallback

  return { loaded, sections, customSections, has, title, body, load }
}
