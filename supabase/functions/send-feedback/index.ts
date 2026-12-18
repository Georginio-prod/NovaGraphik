// Supabase Edge Function — emails Nova each message left in « Donnez-nous votre
// avis » (page Partenaires): idea or remark on the site or the services, with the
// visitor's publication choice and, if given, their contact to answer them.
// Called by the public page (no JWT required). The Resend API key lives in the
// function secret RESEND_API_KEY, never in the browser. If this function is
// unreachable, the page sends the same message through FormSubmit instead.
//
// Deploy:
//   supabase functions deploy send-feedback --project-ref iksyoxumzctnwxeziiad --no-verify-jwt
//   # RESEND_API_KEY is already set for send-quote; reused here.

import { NOVA_INBOX, SITE_HOST, sendEmail } from '../_shared/email.ts'
import { dashboardPath } from '../_shared/dashboard-paths.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const LOGO = 'https://iksyoxumzctnwxeziiad.supabase.co/storage/v1/object/public/media/email-logo.png'
const ADMIN_URL = `https://${SITE_HOST}${dashboardPath('retours')}`
const TOPICS: Record<string, string> = { site: 'Le site web', services: 'Nos prestations', other: 'Autre chose' }
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const esc = (s: unknown) =>
  String(s ?? '').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c] as string))

interface FeedbackData {
  topic: string
  message: string
  name: string
  email: string
  phone: string
  show_name: boolean
}

function read(body: Record<string, unknown>): FeedbackData {
  const text = (key: string, max: number) => String(body[key] ?? '').trim().slice(0, max)
  return {
    topic: TOPICS[String(body.topic)] ? String(body.topic) : 'other',
    message: text('message', 1000),
    name: text('name', 80),
    email: text('email', 160),
    phone: text('phone', 40),
    show_name: body.show_name === true,
  }
}

function buildEmail(d: FeedbackData) {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:8px 0;color:#6b7d83;width:140px;vertical-align:top">${label}</td><td style="padding:8px 0;color:#0c1a1f">${value}</td></tr>`
  const missing = '<span style="color:#8aa1a4">Non renseigné</span>'
  const publication = d.show_name ? `Avec son nom : <strong>${esc(d.name)}</strong>` : 'Anonyme'
  const details = `<table style="width:100%;border-collapse:collapse;font-size:14px">
    ${row('Sujet', `<strong>${esc(TOPICS[d.topic])}</strong>`)}
    ${row('Publication', publication)}
    ${row('Nom', d.name ? esc(d.name) : missing)}
    ${row('E-mail', d.email ? `<a href="mailto:${esc(d.email)}" style="color:#02735e">${esc(d.email)}</a>` : missing)}
    ${row('Téléphone', d.phone ? `<a href="tel:${esc(d.phone.replace(/\s/g, ''))}" style="color:#02735e">${esc(d.phone)}</a>` : missing)}
  </table>`
  const quote = `<div style="margin:0 0 20px;padding:16px 18px;background:#f1f5f4;border-left:4px solid #0cf25d;border-radius:6px;color:#0c1a1f;font-size:15px;line-height:1.55;white-space:pre-line">${esc(d.message)}</div>`
  const action = `<div style="margin:24px 0 4px;text-align:center">
    <a href="${ADMIN_URL}" style="display:inline-block;background:#022c3d;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;font-size:14px">Publier ou traiter ce retour</a>
  </div>`

  return {
    to: NOVA_INBOX,
    replyTo: EMAIL_PATTERN.test(d.email) ? d.email : undefined,
    subject: `Nouvel avis sur le site : ${TOPICS[d.topic]}`,
    html: `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
</head>
<body style="margin:0;padding:24px;background:#eef2f1;font-family:Arial,Helvetica,sans-serif">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e6ecec;border-radius:12px;overflow:hidden">
    <div style="background:#ffffff;padding:26px;text-align:center">
      <img src="${LOGO}" alt="Nova Graphik" width="190" style="display:block;margin:0 auto;background:#ffffff"/>
    </div>
    <div style="background:#022c3d;height:4px;font-size:0;line-height:0">&nbsp;</div>
    <div style="padding:28px;background:#ffffff">
      <h2 style="color:#022c3d;margin:0 0 4px;font-size:20px">Un visiteur vous donne son avis</h2>
      <p style="color:#6b7d83;margin:0 0 20px;font-size:13px">Reçu via « Donnez-nous votre avis » sur ${SITE_HOST}</p>
      ${quote}${details}${action}
    </div>
    <div style="background:#f1f5f4;padding:16px;text-align:center;color:#8aa1a4;font-size:11px">
      ${d.email ? 'Répondez à cet e-mail pour écrire au visiteur.' : 'Le visiteur n’a pas laissé d’e-mail.'}
    </div>
  </div>
</body></html>`,
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS })

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

  try {
    const d = read(await req.json())
    if (d.message.length < 10) return json({ error: 'Message trop court.' }, 400)

    const key = Deno.env.get('RESEND_API_KEY')
    if (!key) return json({ error: 'RESEND_API_KEY manquant.' }, 500)

    await sendEmail(key, buildEmail(d))
    return json({ ok: true })
  } catch (e) {
    console.error('send-feedback : e-mail non envoyé.', e)
    return json({ error: String(e) }, 500)
  }
})
