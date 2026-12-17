import { computed, readonly, ref, type Ref } from 'vue'
import { fr, type Messages } from './messages/fr'
import { en } from './messages/en'
import { DEFAULT_LOCALE, LOCALE_TAGS, localePath, type Locale } from './locales'
import { localizeRow, type Translatable } from './content'

// The site's current language. The router sets it from the URL before each
// page renders (see router.ts); everything else reads it.

const MESSAGES: Record<Locale, Messages> = { fr, en }

const currentLocale = ref<Locale>(DEFAULT_LOCALE)

export function setLocale(locale: Locale): void {
  currentLocale.value = locale
  document.documentElement.lang = locale
}

export function getLocale(): Locale {
  return currentLocale.value
}

/** UI texts in `locale` (defaults to the current language), for code outside components. */
export function messagesFor(locale: Locale = currentLocale.value): Messages {
  return MESSAGES[locale]
}

/** BCP 47 tag of the current language, for Intl formatters. */
export function localeTag(locale: Locale = currentLocale.value): string {
  return LOCALE_TAGS[locale]
}

export function useI18n() {
  const t = computed(() => MESSAGES[currentLocale.value])
  return {
    locale: readonly(currentLocale),
    /** UI texts of the current language: `t.nav.quote` in templates. */
    t,
    /** A site path (written in French) for the current language. */
    localePath: (path: string) => localePath(path, currentLocale.value),
  }
}

/** A CMS row loaded by a page, shown in the current language (see i18n/content). */
export function useLocalizedRow<T extends Translatable>(source: Ref<T | null>) {
  return computed(() => source.value && localizeRow(source.value, currentLocale.value))
}

export type { Locale, Messages }
