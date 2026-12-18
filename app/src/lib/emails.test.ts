import { describe, expect, it } from 'vitest'
import { formatReceivedAt, quotation, renderEmail, replyButtons } from '../../../supabase/functions/_shared/email-template.ts'
import { buildInvitationEmail } from '../../../supabase/functions/manage-admins/invitation-email.ts'
import { buildOrderEmails, readOrder } from '../../../supabase/functions/notify-order/order-emails.ts'
import { buildFeedbackEmail, readFeedback } from '../../../supabase/functions/send-feedback/feedback-email.ts'
import { buildQuoteEmail, readQuoteRequest } from '../../../supabase/functions/send-quote/quote-email.ts'

// The e-mails of the Edge Functions: what they say, not how they look.

const RECEIVED_AT = new Date('2026-12-18T13:35:00Z')

const quoteBody = {
  name: 'Ama Kossi',
  email: 'ama@exemple.com',
  phone: '+228 90000000',
  services: 'Logo professionnel',
  message: 'Pour mon restaurant.\n\n- Logo professionnel : 25 000 FCFA',
  notes: 'Pour mon restaurant.',
  language: '',
  estimate: {
    lines: [{ label: 'Logo professionnel', price: '25 000 FCFA' }],
    deadline: { label: 'Délai : Pas pressé (48 h)', price: 'prix normal' },
    total: { label: 'Estimation', price: '25 000 FCFA' },
  },
}

function quoteHtml(overrides: Record<string, unknown> = {}): string {
  const request = readQuoteRequest({ ...quoteBody, ...overrides })
  if (!request) throw new Error('Demande de devis incomplète')
  return buildQuoteEmail(request, RECEIVED_AT).html
}

describe('formatReceivedAt', () => {
  it('gives the date and time in Lomé', () => {
    expect(formatReceivedAt(RECEIVED_AT)).toBe('18 décembre 2026 à 13\u00a0h\u00a035')
  })
})

describe('replyButtons', () => {
  const contact = { email: 'ama@exemple.com', phone: '+228 90 00 00 00', replySubject: 'Votre devis' }

  it('opens WhatsApp on an international number', () => {
    expect(replyButtons(contact)).toContain('https://wa.me/22890000000')
  })

  it('leaves WhatsApp out when the number has no country code', () => {
    expect(replyButtons({ ...contact, phone: '90 00 00 00' })).not.toContain('wa.me')
  })
})

describe('renderEmail', () => {
  it('still names Nova when the images are blocked', () => {
    const html = renderEmail({ title: 'Titre', subtitle: 'Sous-titre', sections: [], footer: 'Pied' })
    const withoutImages = html.replace(/<img[^>]*>/g, '')

    expect(withoutImages).toContain('GRAPHIK')
  })
})

describe('quotation', () => {
  it('escapes HTML and keeps line breaks', () => {
    expect(quotation('<b>Bravo</b>\nMerci')).toContain('&lt;b&gt;Bravo&lt;/b&gt;<br>Merci')
  })
})

describe('readQuoteRequest', () => {
  it.each(['name', 'email', 'message'])('refuses a request without %s', (field) => {
    expect(readQuoteRequest({ ...quoteBody, [field]: ' ' })).toBeNull()
  })

  it('reads the whole message of a page opened before the estimate was sent apart', () => {
    const request = readQuoteRequest({ ...quoteBody, notes: undefined, estimate: undefined })

    expect(request?.notes).toBe(quoteBody.message)
    expect(request?.estimate).toBeNull()
  })

  it('ignores an attachment link that is not a web address', () => {
    expect(readQuoteRequest({ ...quoteBody, file_url: 'javascript:alert(1)' })?.fileUrl).toBe('')
  })
})

describe('buildQuoteEmail', () => {
  it('keeps each amount on one line', () => {
    const total = { label: 'Estimation', price: '40 800 à 55 200 FCFA' }

    expect(quoteHtml({ estimate: { ...quoteBody.estimate, total } })).toContain('40\u00a0800 à 55\u00a0200\u00a0FCFA')
  })

  it('lays out the estimate', () => {
    const html = quoteHtml()

    expect(html).toContain('Ama Kossi demande un devis')
    expect(html).toContain('Logo professionnel')
    expect(html).toContain('Estimation')
  })

  it('lists the prestations as text without an estimate', () => {
    expect(quoteHtml({ estimate: null, services: 'Aucune prestation' })).toContain('Aucune prestation')
  })

  it('leaves the message out when the visitor wrote nothing', () => {
    expect(quoteHtml({ notes: '' })).not.toContain('Son message')
  })

  it('escapes what the visitor typed', () => {
    const html = quoteHtml({ name: '<script>', notes: '<img src=x>' })

    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img src=x>')
  })

  it('links the attached file', () => {
    expect(quoteHtml({ file_url: 'https://exemple.com/brief.pdf', file_name: 'brief.pdf' })).toContain('>brief.pdf</a>')
  })
})

describe('buildFeedbackEmail', () => {
  it('answers the visitor who left an e-mail', () => {
    const email = buildFeedbackEmail(readFeedback({ message: 'Très beau site', email: 'ama@exemple.com' }), RECEIVED_AT)

    expect(email.replyTo).toBe('ama@exemple.com')
  })

  it('says when there is no way to answer', () => {
    const email = buildFeedbackEmail(readFeedback({ message: 'Très beau site' }), RECEIVED_AT)

    expect(email.replyTo).toBeUndefined()
    expect(email.html).toContain("n'a pas laissé d'e-mail")
  })
})

describe('buildOrderEmails', () => {
  const body = { promotion_title: 'Menu du midi', promo_code: 'NOVA10', customer_name: 'Ama', customer_email: 'ama@exemple.com' }
  const recipients = (overrides = {}) =>
    buildOrderEmails(readOrder({ ...body, ...overrides }), RECEIVED_AT).map(({ recipient }) => recipient)

  it('writes to Nova and to the customer', () => {
    expect(recipients()).toEqual(['Nova', 'client'])
  })

  it('also writes to the merchant who has an address', () => {
    expect(recipients({ merchant_email: 'resto@exemple.com' })).toEqual(['Nova', 'commerçant', 'client'])
  })

  it('gives the customer their promo code', () => {
    const customerEmail = buildOrderEmails(readOrder(body), RECEIVED_AT).at(-1)

    expect(customerEmail?.to).toBe('ama@exemple.com')
    expect(customerEmail?.html).toContain('NOVA10')
  })
})

describe('buildInvitationEmail', () => {
  it('gives the new admin their whole sign-in link', () => {
    const email = buildInvitationEmail('ama@exemple.com', 'https://novagraphikvisu.com/bienvenue?token_hash=abc&type=invite')

    expect(email.to).toBe('ama@exemple.com')
    expect(email.html).toContain('href="https://novagraphikvisu.com/bienvenue?token_hash=abc&amp;type=invite"')
  })
})
