// The e-mail Nova receives for each message left in « Donnez-nous votre avis ».
// No Deno API here: the site's test suite imports this file too.

import { type Email, NOVA_INBOX, SITE_HOST } from '../_shared/email.ts'
import { dashboardPath } from '../_shared/dashboard-paths.ts'
import {
  detailsTable,
  emailLink,
  escapeHtml,
  formatReceivedAt,
  phoneLink,
  primaryButton,
  quotation,
  renderEmail,
} from '../_shared/email-template.ts'

const ADMIN_URL = `https://${SITE_HOST}${dashboardPath('retours')}`
const TOPICS: Record<string, string> = { site: 'Le site web', services: 'Nos prestations', other: 'Autre chose' }
const DEFAULT_TOPIC = 'other'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MISSING = 'Non renseigné'

export interface FeedbackData {
  topic: string
  message: string
  name: string
  email: string
  phone: string
  show_name: boolean
}

export function readFeedback(body: Record<string, unknown>): FeedbackData {
  const text = (key: string, max: number) => String(body[key] ?? '').trim().slice(0, max)
  const topic = String(body.topic)
  return {
    topic: TOPICS[topic] ? topic : DEFAULT_TOPIC,
    message: text('message', 1000),
    name: text('name', 80),
    email: text('email', 160),
    phone: text('phone', 40),
    show_name: body.show_name === true,
  }
}

export function buildFeedbackEmail(feedback: FeedbackData, receivedAt: Date): Email {
  const { topic, message, name, email, phone, show_name } = feedback
  return {
    to: NOVA_INBOX,
    replyTo: EMAIL_PATTERN.test(email) ? email : undefined,
    subject: `Nouvel avis sur le site : ${TOPICS[topic]}`,
    html: renderEmail({
      title: 'Un visiteur vous donne son avis',
      subtitle: `Avis reçu le ${formatReceivedAt(receivedAt)}`,
      sections: [
        quotation(message),
        detailsTable([
          { label: 'Sujet', value: escapeHtml(TOPICS[topic]) },
          { label: 'Publication', value: show_name ? 'Avec son nom' : 'Anonyme' },
          { label: 'Nom', value: name ? escapeHtml(name) : MISSING },
          { label: 'E-mail', value: email ? emailLink(email) : MISSING },
          { label: 'Téléphone', value: phone ? phoneLink(phone) : MISSING },
        ]),
        primaryButton(ADMIN_URL, 'Publier ou traiter ce retour'),
      ],
      footer: `Avis envoyé depuis ${SITE_HOST}. ${replyNote(email)}`,
    }),
  }
}

function replyNote(email: string): string {
  return email ? 'Répondre à cet e-mail écrit directement au visiteur.' : "Le visiteur n'a pas laissé d'e-mail."
}
