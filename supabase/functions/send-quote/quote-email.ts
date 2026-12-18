// The e-mail Nova receives for each quote request, from the body the form sends.
// No Deno API here: the site's test suite imports this file too.

import { type Email, NOVA_INBOX, SITE_HOST } from '../_shared/email.ts'
import {
  type DetailRow,
  detailsTable,
  emailLink,
  escapeHtml,
  formatReceivedAt,
  heading,
  link,
  paragraph,
  phoneLink,
  renderEmail,
  replyButtons,
  totalLine,
} from '../_shared/email-template.ts'

const MAX_ESTIMATE_LINES = 60

export interface PriceLine {
  label: string
  price: string
}

/** The estimate the visitor saw, already worded in French by the form. */
export interface QuoteEmailEstimate {
  lines: PriceLine[]
  deadline: PriceLine
  total: PriceLine
}

export interface QuoteEmailRequest {
  name: string
  email: string
  phone: string
  services: string
  /** What the visitor wrote. */
  notes: string
  /** The visitor's language, when it is not French. */
  language: string
  /** Null when the visitor picked no prestation. */
  estimate: QuoteEmailEstimate | null
  fileUrl: string
  fileName: string
}

/** Reads the form's body; null when a required field is missing. */
export function readQuoteRequest(body: Record<string, unknown>): QuoteEmailRequest | null {
  const message = textOf(body.message)
  const request = {
    name: textOf(body.name),
    email: textOf(body.email),
    phone: textOf(body.phone),
    services: textOf(body.services),
    // A page opened before this version sends only `message`, estimate included.
    notes: body.notes === undefined ? message : textOf(body.notes),
    language: textOf(body.language),
    estimate: readEstimate(body.estimate),
    fileUrl: webUrlOf(body.file_url),
    fileName: textOf(body.file_name),
  }
  return request.name && request.email && message ? request : null
}

function readEstimate(value: unknown): QuoteEmailEstimate | null {
  if (!isRecord(value) || !Array.isArray(value.lines) || !value.lines.length) return null
  return {
    lines: value.lines.slice(0, MAX_ESTIMATE_LINES).map(readPriceLine),
    deadline: readPriceLine(value.deadline),
    total: readPriceLine(value.total),
  }
}

function readPriceLine(value: unknown): PriceLine {
  const line = isRecord(value) ? value : {}
  return { label: keepAmountsWhole(textOf(line.label)), price: keepAmountsWhole(textOf(line.price)) }
}

/** "25 000 FCFA" and "+20 %" never break across two lines. */
function keepAmountsWhole(text: string): string {
  return text.replace(/(\d) (?=\d{3}|FCFA|%)/g, '$1\u00a0')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function textOf(value: unknown): string {
  return String(value ?? '').trim()
}

function webUrlOf(value: unknown): string {
  const url = textOf(value)
  return url.startsWith('https://') ? url : ''
}

export function buildQuoteEmail(request: QuoteEmailRequest, receivedAt: Date): Email {
  const { name, email, phone, notes } = request
  return {
    to: NOVA_INBOX,
    replyTo: email,
    subject: `Nouvelle demande de devis : ${name}`,
    html: renderEmail({
      title: `${name} demande un devis`,
      subtitle: `Demande reçue le ${formatReceivedAt(receivedAt)}`,
      sections: [
        heading('Son projet') + projectBlock(request),
        ...(notes ? [heading('Son message') + paragraph(notes)] : []),
        heading('Ses coordonnées') + detailsTable(contactRows(request)),
        replyButtons({ email, phone, replySubject: 'Votre demande de devis Nova Graphik' }),
      ],
      footer: `Demande envoyée depuis ${SITE_HOST}. Répondre à cet e-mail écrit directement au client.`,
    }),
  }
}

function projectBlock({ estimate, services }: QuoteEmailRequest): string {
  if (!estimate) return paragraph(services || 'Aucune prestation')
  const rows = [...estimate.lines, estimate.deadline].map(({ label, price }) => ({ label, value: escapeHtml(price) }))
  return detailsTable(rows) + totalLine(estimate.total.label, estimate.total.price)
}

function contactRows({ email, phone, language, fileUrl, fileName }: QuoteEmailRequest): DetailRow[] {
  return [
    { label: 'E-mail', value: emailLink(email) },
    { label: 'Téléphone', value: phone ? phoneLink(phone) : 'Non renseigné' },
    ...(language ? [{ label: 'Langue', value: escapeHtml(language) }] : []),
    ...(fileUrl ? [{ label: 'Fichier joint', value: link(fileUrl, fileName || 'Télécharger') }] : []),
  ]
}
