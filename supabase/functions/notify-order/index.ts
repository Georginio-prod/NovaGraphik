// Supabase Edge Function: notifies about a new order placed with a Nova promo
// code. Sends an e-mail via Resend to: Nova (proof of conversion), the merchant
// whose promo it is (if an address is provided), and the customer (confirmation).
// Called by the public promotion page (no JWT required). The Resend API key lives
// in the function secret RESEND_API_KEY, never in the browser.
//
// Deploy:
//   supabase functions deploy notify-order --project-ref <ref> --no-verify-jwt
//   # RESEND_API_KEY is already set for send-quote; reused here.

import { sendEmail } from '../_shared/email.ts'
import { loadHeaderImages } from '../_shared/email-images.ts'
import { buildOrderEmails, type OrderEmail, readOrder } from './order-emails.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function logRejectedSends(emails: OrderEmail[], results: PromiseSettledResult<void>[]) {
  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      console.error(`notify-order : e-mail non envoyé (destinataire : ${emails[i].recipient}).`, result.reason)
    }
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS })

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

  try {
    const order = readOrder(await req.json())
    if (!order.customer_name || !order.customer_email) return json({ error: 'Champs requis manquants.' }, 400)

    const key = Deno.env.get('RESEND_API_KEY')
    if (!key) return json({ error: 'RESEND_API_KEY manquant.' }, 500)

    const emails = buildOrderEmails(order, new Date())
    const images = await loadHeaderImages()
    const results = await Promise.allSettled(emails.map((email) => sendEmail(key, email, images)))
    logRejectedSends(emails, results)

    const sent = results.filter((r) => r.status === 'fulfilled').length
    return json({ ok: sent > 0, sent, total: results.length })
  } catch (e) {
    console.error('notify-order : notification de commande échouée.', e)
    return json({ error: String(e) }, 500)
  }
})
