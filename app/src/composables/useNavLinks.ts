import { computed } from 'vue'
import { useNav } from '@/composables/useEditable'
import { useI18n } from '@/i18n'

const CONTACT_PATH = '/contact'

/**
 * The site's main pages, linked from the navbar and the footer: the CMS links
 * (written with French paths), or the static fallback while they load or if the
 * API is down, pointing at the current language's pages. The code renames some
 * of them ("Nos projets") and adds its own pages before Contact.
 */
export function useNavLinks() {
  const { t, localePath } = useI18n()
  const { items, loaded, load } = useNav()

  const links = computed(() => {
    const { fallback, labels, added } = t.value.nav
    const pages = (loaded.value && items.value.length ? items.value : fallback).map(({ label, path }) => ({
      label: labels[path] ?? label,
      path,
    }))
    const missing = added.filter(({ path }) => !pages.some((page) => page.path === path))
    const contactIndex = pages.findIndex(({ path }) => path === CONTACT_PATH)
    const insertAt = contactIndex === -1 ? pages.length : contactIndex
    return [...pages.slice(0, insertAt), ...missing, ...pages.slice(insertAt)].map(({ label, path }) => ({
      label,
      path: localePath(path),
    }))
  })

  return { links, load }
}
