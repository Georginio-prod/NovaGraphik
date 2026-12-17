import { NOVA_CONTACT_EMAIL } from '@/composables/useContacts'

// FormSubmit emails a form to Nova's inbox straight from the browser. It is the
// fallback of the Edge Functions (send-quote, send-feedback): if they are ever
// unreachable, the message still reaches contact@novagraphikvisu.com.

interface FormSubmitResponse {
  success?: string | boolean
  message?: string
}

/** `fields` are shown as a table in the email; FormSubmit options start with `_`. */
export async function sendToNovaInbox(fields: Record<string, string>): Promise<void> {
  const response = await fetch(`https://formsubmit.co/ajax/${NOVA_CONTACT_EMAIL}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ _template: 'table', ...fields }),
  })
  if (!response.ok) throw new Error(`FormSubmit ${response.status}`)
  // FormSubmit can answer 200 without sending anything (e.g. inbox not activated
  // yet): only its `success` field tells whether the email left.
  const result = (await response.json()) as FormSubmitResponse
  if (String(result.success) !== 'true') throw new Error(`FormSubmit : ${result.message ?? 'envoi refusé'}`)
}
