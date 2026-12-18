// Supabase Edge Function: e-mails Nova each quote request, through Resend.
// Called by the public contact form (no JWT required). The Resend API key lives
// in the function secret RESEND_API_KEY and is never exposed to the browser.
//
// Deploy:
//   supabase functions deploy send-quote --project-ref <ref> --no-verify-jwt
//   supabase secrets set RESEND_API_KEY=re_xxx --project-ref <ref>

import { EmailRejectedError, sendEmail } from '../_shared/email.ts'
import { loadHeaderImages } from '../_shared/email-images.ts'
import { buildQuoteEmail, readQuoteRequest } from './quote-email.ts'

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
    const request = readQuoteRequest(await req.json())
    if (!request) return json({ error: 'Champs requis manquants.' }, 400)

    const key = Deno.env.get('RESEND_API_KEY')
    if (!key) return json({ error: 'RESEND_API_KEY manquant.' }, 500)

    await sendEmail(key, buildQuoteEmail(request, new Date()), await loadHeaderImages())
    return json({ ok: true })
  } catch (e) {
    console.error('send-quote : demande de devis non envoyée.', e)
    if (e instanceof EmailRejectedError) return json({ error: 'Envoi e-mail échoué.', detail: e.detail }, 502)
    return json({ error: String(e) }, 500)
  }
})
