import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useHead, useSeoMeta } from '@unhead/vue'
import { useRoute } from 'vue-router'
import { DEFAULT_OG_IMAGE, SITE_NAME, absoluteUrl, metaDescription, pageTitle } from '@/lib/seo'
import { useI18n } from '@/i18n'
import { INTERNATIONAL_LOCALE, LOCALES, OG_LOCALES, localePath } from '@/i18n/locales'

export interface SeoInput {
  /** Page title without the brand suffix (e.g. "Portfolio"). Omit for home. */
  title?: MaybeRefOrGetter<string | undefined>
  /** Meta description, shortened when too long. Falls back to the brand default. */
  description?: MaybeRefOrGetter<string | undefined>
  /** Absolute image URL for social cards. Falls back to the brand OG image. */
  image?: MaybeRefOrGetter<string | undefined>
  /** Canonical path; defaults to the current route path. */
  path?: MaybeRefOrGetter<string | undefined>
  /** "article" for blog posts, otherwise "website". */
  type?: 'website' | 'article'
  /** Set true to keep a page out of the index (e.g. admin, thin pages). */
  noindex?: MaybeRefOrGetter<boolean | undefined>
}

/**
 * Set per-page SEO tags (title, description, canonical, language alternates,
 * Open Graph, Twitter). Reactive: pass refs/getters and the head updates as
 * async content loads.
 */
export function useSeo(input: SeoInput = {}): void {
  const route = useRoute()
  const { t, locale } = useI18n()

  const title = computed(() => pageTitle(toValue(input.title), t.value.seo.homeTitle))
  const description = computed(() => metaDescription(toValue(input.description) || t.value.seo.defaultDescription))
  const image = computed(() => toValue(input.image) || DEFAULT_OG_IMAGE)
  const path = computed(() => toValue(input.path) ?? route.path)
  const canonical = computed(() => absoluteUrl(path.value))
  const robots = computed(() => (toValue(input.noindex) ? 'noindex, nofollow' : 'index, follow'))

  // hreflang: each language version points to all of them.
  const alternates = computed(() => toValue(input.noindex) ? [] : [
    ...LOCALES.map((alternate) => ({
      rel: 'alternate' as const,
      hreflang: alternate,
      href: absoluteUrl(localePath(path.value, alternate)),
    })),
    { rel: 'alternate' as const, hreflang: 'x-default', href: absoluteUrl(localePath(path.value, INTERNATIONAL_LOCALE)) },
  ])

  useHead({
    htmlAttrs: { lang: locale },
    title,
    link: computed(() => [{ rel: 'canonical' as const, href: canonical.value }, ...alternates.value]),
    meta: [{ name: 'robots', content: robots }],
  })

  useSeoMeta({
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: input.type ?? 'website',
    ogUrl: canonical,
    ogImage: image,
    ogSiteName: SITE_NAME,
    ogLocale: () => OG_LOCALES[locale.value],
    twitterCard: 'summary_large_image',
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: image,
  })
}
