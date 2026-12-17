import { AUTO_LOCALE, type AutoTranslations } from '../../../supabase/functions/_shared/auto-translation.ts'
import { DEFAULT_LOCALE, type Locale } from './locales'

// CMS rows keep French in their columns. Their English comes in two layers:
// `i18n_auto`, translated automatically after each save from the dashboard,
// and `i18n` ({ en: { title: '…' } }), what the admin writes by hand in
// « Version anglaise », which wins. Anything not translated yet stays French.

export type Translations = Partial<Record<Locale, Record<string, unknown>>>

export interface Translatable {
  i18n?: Translations | null
  i18n_auto?: AutoTranslations | null
}

/** The row as shown in `locale`. French rows (and untranslated ones) come back as they are. */
export function localizeRow<T extends Translatable>(row: T, locale: Locale): T {
  if (locale === DEFAULT_LOCALE) return row
  const layers = [automaticTranslation(row, locale), row.i18n?.[locale]].filter(Boolean)
  return layers.reduce<T>((localized, translation) => mergeTranslation(localized, translation), row)
}

function automaticTranslation(row: Translatable, locale: Locale): Record<string, unknown> | undefined {
  return locale === AUTO_LOCALE ? row.i18n_auto?.en : undefined
}

/**
 * The automatic English of the text at `path` (`data.items.0.title`), if it
 * was made from `french`: a dashboard field shows it as its placeholder.
 */
export function currentAutomaticText(row: Translatable, path: string, french: string): string {
  const auto = row.i18n_auto
  const english = path.split('.').reduce<unknown>((node, key) => (isObject(node) ? node[key] : undefined), auto?.en)
  const isCurrent = typeof english === 'string' && auto?.sources?.en?.[path] === french
  return isCurrent ? english : ''
}

export function localizeRows<T extends Translatable>(rows: readonly T[], locale: Locale): T[] {
  return rows.map((row) => localizeRow(row, locale))
}

/**
 * Lays `translation` over `source`: non-empty strings replace, objects merge key
 * by key, arrays merge index by index (a translated list item keeps the
 * untranslated fields of its French item, such as an icon or an image).
 */
export function mergeTranslation<T>(source: T, translation: unknown): T {
  if (typeof translation === 'string') return (translation.trim() ? translation : source) as T
  if (Array.isArray(source) && Array.isArray(translation)) {
    return source.map((item, index) => mergeTranslation(item, translation[index])) as T
  }
  if (isPlainObject(source) && isPlainObject(translation)) {
    const merged: Record<string, unknown> = { ...source }
    for (const [key, value] of Object.entries(translation)) merged[key] = mergeTranslation(source[key], value)
    return merged as T
  }
  return source
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
