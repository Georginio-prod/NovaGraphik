import { DEFAULT_LOCALE, localePath, type Locale } from '@/i18n/locales'

// Public site configuration. Used to build absolute URLs (e.g. the target a
// promotion QR code points to) so a scan lands on the live site.
export const SITE_URL = 'https://novagraphikvisu.com'

/** Absolute URL of a promotion's detail page on the live site, in `locale`. */
export function promoUrl(slug: string, locale: Locale = DEFAULT_LOCALE): string {
  return `${SITE_URL}${localePath(slug ? `/promotions/${slug}` : '/', locale)}`
}
