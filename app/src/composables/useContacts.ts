import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'
import { useI18n } from '@/i18n'

/** Nova's single inbox: the Edge Functions and the quote-form fallback send here too. */
export const NOVA_CONTACT_EMAIL = 'contact@novagraphikvisu.com'
const DEFAULT_PHONE = '+228 97 99 63 46'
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

// wa.me wants the international number as digits only, then the prefilled message.
export const whatsappHref = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`

/** Nova's public contact details (dashboard settings, with defaults), each with its link. */
export function useContacts() {
  const { get } = useSettings()
  const { t } = useI18n()

  const email = computed(() => get('contact_email', NOVA_CONTACT_EMAIL))
  const phone = computed(() => get('contact_phone', DEFAULT_PHONE))
  const location = computed(() => get('contact_location', DEFAULT_LOCATION))

  const contacts = computed<ContactDetail[]>(() => [
    { icon: 'mail', label: t.value.contacts.email, value: email.value, href: mailtoHref(email.value) },
    { icon: 'phone', label: t.value.contacts.phone, value: phone.value, href: telHref(phone.value) },
    { icon: 'map-pin', label: t.value.contacts.location, value: location.value },
  ])

  return { contacts, email, phone, location }
}
