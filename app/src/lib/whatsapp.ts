// Click-to-chat links (wa.me) with a message already written for the visitor,
// so Nova knows which page or project the conversation started from.

const CLICK_TO_CHAT_URL = 'https://wa.me/'
const GREETING = 'Bonjour Nova Graphik'

/** wa.me link to `phone` (any format), optionally with a pre-filled `message`. */
export function whatsappHref(phone: string, message = ''): string {
  const digits = phone.replace(/\D/g, '')
  const text = message.trim()
  return `${CLICK_TO_CHAT_URL}${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`
}

/** The pre-filled messages, one per place the conversation can start from. */
export const whatsappMessage = {
  general: () => `${GREETING}, j'aimerais parler d'un projet.`,
  service: (service: string) => `${GREETING}, je suis intéressé(e) par vos services en ${service}.`,
  project: (title: string) => `${GREETING}, j'ai vu le projet « ${title} » et j'aimerais un projet similaire.`,
  estimate: (summary: string) => `${GREETING}, voici mon estimation faite sur votre site :\n${summary}`,
}
