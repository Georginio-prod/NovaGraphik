// The e-mails sent for an order placed with a Nova promo code: to Nova, to the
// merchant whose promotion it is, and to the customer.
// No Deno API here: the site's test suite imports this file too.

import { type Email, NOVA_INBOX, SITE_HOST } from '../_shared/email.ts'
import {
  type DetailRow,
  detailsTable,
  emailLink,
  escapeHtml,
  formatReceivedAt,
  heading,
  paragraph,
  phoneLink,
  promoCode,
  renderEmail,
  replyButtons,
} from '../_shared/email-template.ts'

export interface OrderData {
  promotion_title: string
  promo_code: string
  offer_label: string
  customer_name: string
  customer_email: string
  customer_phone: string
  message: string
  /** Empty when the promotion has no merchant address. */
  merchant_email: string
}

/** An order e-mail, labelled with who receives it so a rejected send can be traced. */
export interface OrderEmail extends Email {
  recipient: 'Nova' | 'commerçant' | 'client'
}

export function readOrder(body: Record<string, unknown>): OrderData {
  const text = (key: keyof OrderData) => String(body[key] ?? '').trim()
  return {
    promotion_title: text('promotion_title'),
    promo_code: text('promo_code'),
    offer_label: text('offer_label'),
    customer_name: text('customer_name'),
    customer_email: text('customer_email'),
    customer_phone: text('customer_phone'),
    message: text('message'),
    merchant_email: text('merchant_email'),
  }
}

export function buildOrderEmails(order: OrderData, receivedAt: Date): OrderEmail[] {
  return [
    buildNovaEmail(order, receivedAt),
    ...(order.merchant_email ? [buildMerchantEmail(order, receivedAt)] : []),
    buildCustomerEmail(order, receivedAt),
  ]
}

/** Nova: proof of conversion. */
function buildNovaEmail(order: OrderData, receivedAt: Date): OrderEmail {
  return {
    recipient: 'Nova',
    to: NOVA_INBOX,
    replyTo: order.customer_email,
    subject: `Nouvelle commande avec code promo : ${order.promo_code}`,
    html: renderEmail({
      title: `${order.customer_name} passe commande avec un code promo`,
      subtitle: `Commande reçue le ${formatReceivedAt(receivedAt)}`,
      sections: leadSections(order),
      footer: `Commande envoyée depuis ${SITE_HOST}. Répondre à cet e-mail écrit directement au client.`,
    }),
  }
}

/** Merchant whose promotion it is: receives the lead. */
function buildMerchantEmail(order: OrderData, receivedAt: Date): OrderEmail {
  return {
    recipient: 'commerçant',
    to: order.merchant_email,
    replyTo: order.customer_email,
    subject: `Nouvelle commande Nova Graphik : ${order.promo_code}`,
    html: renderEmail({
      title: `${order.customer_name} commande avec votre promotion`,
      subtitle: `Commande reçue le ${formatReceivedAt(receivedAt)}`,
      sections: leadSections(order),
      footer: 'Commande transmise par Nova Graphik. Répondre à cet e-mail écrit directement au client.',
    }),
  }
}

/** Customer: confirmation with their code. */
function buildCustomerEmail(order: OrderData, receivedAt: Date): OrderEmail {
  return {
    recipient: 'client',
    to: order.customer_email,
    replyTo: NOVA_INBOX,
    subject: `Votre commande est bien enregistrée : ${order.promotion_title}`,
    html: renderEmail({
      title: `Merci ${order.customer_name}, votre commande est enregistrée`,
      subtitle: `Commande reçue le ${formatReceivedAt(receivedAt)}`,
      sections: [
        paragraph('Conservez votre code promo et présentez-le lors de votre commande.'),
        promoCode(order.promo_code),
        heading('Votre commande') + detailsTable(orderRows(order)),
        ...messageSection('Votre message', order.message),
      ],
      footer: `Une question ? Répondez à cet e-mail, Nova Graphik vous lit. ${SITE_HOST}`,
    }),
  }
}

/** What Nova and the merchant need to follow up the order. */
function leadSections(order: OrderData): string[] {
  const { customer_email: email, customer_phone: phone, message, promo_code, promotion_title } = order
  return [
    promoCode(promo_code),
    heading('La commande') + detailsTable(orderRows(order)),
    ...messageSection('Son message', message),
    heading('Ses coordonnées') +
      detailsTable([
        { label: 'E-mail', value: emailLink(email) },
        { label: 'Téléphone', value: phone ? phoneLink(phone) : 'Non renseigné' },
      ]),
    replyButtons({ email, phone, replySubject: `Votre commande : ${promotion_title}` }),
  ]
}

function orderRows({ promotion_title, offer_label }: OrderData): DetailRow[] {
  return [
    { label: 'Promotion', value: escapeHtml(promotion_title) },
    ...(offer_label ? [{ label: 'Offre', value: escapeHtml(offer_label) }] : []),
  ]
}

function messageSection(title: string, message: string): string[] {
  return message ? [heading(title) + paragraph(message)] : []
}
