// Supabase Edge Function: e-mails Nova each message left in « Donnez-nous votre
// avis » (page Partenaires): idea or remark on the site or the services, with the
// visitor's publication choice and, if given, their contact to answer them.
// Called by the public page (no JWT required). The Resend API key lives in the
// function secret RESEND_API_KEY, never in the browser. If this function is
// unreachable, the page sends the same message through FormSubmit instead.
//
// Deploy:
//   supabase functions deploy send-feedback --project-ref iksyoxumzctnwxeziiad --no-verify-jwt
//   # RESEND_API_KEY is already set for send-quote; reused here.

import { sendEmail } from '../_shared/email.ts'
import { loadHeaderImages } from '../_shared/email-images.ts'
import { buildFeedbackEmail, readFeedback } from './feedback-email.ts'

const MIN_MESSAGE_LENGTH = 10
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS })

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

  try {
    const feedback = readFeedback(await req.json())
    if (feedback.message.length < MIN_MESSAGE_LENGTH) return json({ error: 'Message trop court.' }, 400)

    const key = Deno.env.get('RESEND_API_KEY')
    if (!key) return json({ error: 'RESEND_API_KEY manquant.' }, 500)

    await sendEmail(key, buildFeedbackEmail(feedback, new Date()), await loadHeaderImages())
    return json({ ok: true })
  } catch (e) {
    console.error('send-feedback : e-mail non envoyé.', e)
    return json({ error: String(e) }, 500)
  }
})
