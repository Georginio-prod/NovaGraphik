import { NOVA_CONTACT_EMAIL } from '@/composables/useContacts'
import { supabase } from '@/lib/supabase'

// Quote requests are emailed to Nova's inbox by the `send-quote` Supabase Edge
// Function, which builds a branded HTML email (Nova logo + a "Télécharger la
// pièce jointe" button) and sends it through Resend. The Resend key stays
// server-side. Any attached file is first uploaded to Supabase Storage and its
// download link is included in the email. If the function is ever unreachable,
// FormSubmit delivers the request instead so it is never lost.

export interface QuoteRequest {
  name: string
  email: string
  phone: string
  services: string
  message: string
}

interface UploadedAttachment {
  url: string
  name: string
}

interface FormSubmitResponse {
  success?: string | boolean
  message?: string
}

export const QUOTE_INBOX = NOVA_CONTACT_EMAIL
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

const ATTACHMENT_BUCKET = 'quote-files'
const ATTACHMENT_FOLDER = 'devis'
const NO_ATTACHMENT: UploadedAttachment = { url: '', name: '' }

export async function sendQuoteRequest(request: QuoteRequest, attachment: File | null): Promise<void> {
  const uploaded = attachment ? await uploadAttachment(attachment) : NO_ATTACHMENT
  try {
    await sendViaFunction(request, uploaded)
  } catch (functionError) {
    await sendViaFormSubmit(request, uploaded).catch((fallbackError: unknown) => {
      throw new AggregateError([functionError, fallbackError], 'Demande de devis non envoyée')
    })
  }
}

async function uploadAttachment(file: File): Promise<UploadedAttachment> {
  const extension = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : ''
  const path = `${ATTACHMENT_FOLDER}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}${extension}`
  const storage = supabase.storage.from(ATTACHMENT_BUCKET)
  const { error } = await storage.upload(path, file, { contentType: file.type || undefined })
  if (error) throw new Error(`Pièce jointe « ${file.name} » non envoyée`, { cause: error })
  return { url: storage.getPublicUrl(path).data.publicUrl, name: file.name }
}

async function sendViaFunction(request: QuoteRequest, attachment: UploadedAttachment) {
  const { data, error } = await supabase.functions.invoke('send-quote', {
    body: { ...request, file_url: attachment.url, file_name: attachment.name },
  })
  if (error || !(data as { ok?: boolean } | null)?.ok) throw error ?? new Error('send-quote a refusé la demande')
}

async function sendViaFormSubmit(request: QuoteRequest, attachment: UploadedAttachment) {
  const body: Record<string, string> = {
    Nom: request.name,
    Email: request.email,
    'Téléphone': request.phone,
    Prestations: request.services,
    Message: request.message,
    _subject: `Nouvelle demande de devis — ${request.name}`,
    _template: 'table',
    _replyto: request.email,
  }
  if (attachment.url) body['Fichier joint'] = attachment.url
  const response = await fetch(`https://formsubmit.co/ajax/${QUOTE_INBOX}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`FormSubmit ${response.status}`)
  // FormSubmit can answer 200 without sending anything (e.g. inbox not activated
  // yet): only its `success` field tells whether the email left.
  const result = (await response.json()) as FormSubmitResponse
  if (String(result.success) !== 'true') throw new Error(`FormSubmit : ${result.message ?? 'envoi refusé'}`)
}
