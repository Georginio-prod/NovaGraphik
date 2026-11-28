import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'

/** Nova's single inbox: the Edge Functions and the quote-form fallback send here too. */
export const NOVA_CONTACT_EMAIL = 'contact@novagraphikvisu.com'
export const DEFAULT_PHONE = '+228 97 99 63 46'
const DEFAULT_LOCATION = 'Lomé, Togo'

export interface ContactDetail {
  icon: string
  label: string
  value: string
  /** `mailto:` / `tel:` link; absent when the detail is not actionable (location). */
  href?: string
}

export const mailtoHref = (email: string) => `mailto:${email.trim()}`

// RFC 3966 forbids spaces in a tel: URI, so keep only the digits and the leading +.
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`

/** Nova's public contact details (dashboard settings, with defaults), each with its link. */
export function useContacts() {
  const { get } = useSettings()

  const contacts = computed<ContactDetail[]>(() => {
    const email = get('contact_email', NOVA_CONTACT_EMAIL)
    const phone = get('contact_phone', DEFAULT_PHONE)
    return [
      { icon: 'mail', label: 'E-mail', value: email, href: mailtoHref(email) },
      { icon: 'phone', label: 'Téléphone', value: phone, href: telHref(phone) },
      { icon: 'map-pin', label: 'Localisation', value: get('contact_location', DEFAULT_LOCATION) },
    ]
  })

  return { contacts }
}
