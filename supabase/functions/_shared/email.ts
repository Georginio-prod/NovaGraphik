// Shared by the Edge Functions that email through Resend (send-quote, notify-order, send-feedback).
// The `_shared` folder is not deployed as a function: the CLI bundles it into each
// function that imports it.

export const NOVA_INBOX = 'contact@novagraphikvisu.com'
// The sender domain must be verified in Resend (DKIM + SPF records in the
// Hostinger DNS); otherwise Resend only delivers to the account owner's address.
export const EMAIL_FROM = `Nova Graphik <${NOVA_INBOX}>`
export const SITE_HOST = 'novagraphikvisu.com'

const RESEND_ENDPOINT = 'https://api.resend.com/emails'

/** An image shown in the HTML through `cid:<contentId>`. */
export interface InlineImage {
  filename: string
  contentId: string
  contentType: string
  /** Base64. */
  content: string
}

export interface Email {
  to: string
  subject: string
  html: string
  replyTo?: string
}

/** Resend answered with an error status: the message carries the status and body for the logs. */
export class EmailRejectedError extends Error {
  readonly detail: string

  constructor(status: number, detail: string) {
    super(`Resend a refusé l'e-mail (${status}) : ${detail}`)
    this.name = 'EmailRejectedError'
    this.detail = detail
  }
}

export async function sendEmail(
  apiKey: string,
  { to, subject, html, replyTo }: Email,
  images: InlineImage[] = [],
): Promise<void> {
  const response = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [to],
      subject,
      html,
      ...(replyTo ? { reply_to: replyTo } : {}),
      attachments: images.map(({ filename, contentId, contentType, content }) => ({
        filename,
        content,
        content_id: contentId,
        content_type: contentType,
      })),
    }),
  })
  if (!response.ok) throw new EmailRejectedError(response.status, await response.text())
}
