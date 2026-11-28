import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'
import { DEFAULT_PHONE } from '@/composables/useContacts'
import { whatsappHref } from '@/lib/whatsapp'

/** Nova's WhatsApp number (dashboard setting, else the contact phone) and its chat links. */
export function useWhatsApp() {
  const { get } = useSettings()
  const number = computed(() => get('contact_whatsapp') || get('contact_phone', DEFAULT_PHONE))
  const hrefFor = (message: string) => whatsappHref(number.value, message)
  return { number, hrefFor }
}
