import { ref } from 'vue'
import { api } from '@/lib/api'
import { readCache, writeCache } from '@/lib/cache'
import { getLocale } from '@/i18n'
import { DEFAULT_LOCALE, type Locale } from '@/i18n/locales'

// Shared singleton of public site settings (contact info, social links…).
const settings = ref<Record<string, string>>(readCache<Record<string, string>>('settings') ?? {})
let loaded = false

/** Settings key holding the `locale` version of a text setting: footer_description → footer_description_en. */
export function localizedSettingKey(key: string, locale: Locale): string {
  return locale === DEFAULT_LOCALE ? key : `${key}_${locale}`
}

export function useSettings() {
  async function load(force = false) {
    if (loaded && !force) return settings.value
    try {
      const data = await api.get<{ settings: Record<string, string> }>('/settings')
      settings.value = data.settings || {}
      writeCache('settings', settings.value)
    } catch {
      // keep defaults
    }
    loaded = true
    return settings.value
  }

  const get = (key: string, fallback = '') => settings.value[key] || fallback

  /** A text setting in the current language, falling back to its French version. */
  const getText = (key: string, fallback = '') =>
    settings.value[localizedSettingKey(key, getLocale())] || get(key, fallback)

  return { settings, load, get, getText }
}
