// Supabase Edge Function: who can open the dashboard (page « Accès »).
//
//   { action: 'list' }               every admin: the team, and whether the caller manages it
//   { action: 'invite', email }      the owner: adds an admin and e-mails them a link
//                                    to choose a password (again = resends the link)
//   { action: 'remove', userId }     the owner: deletes an admin's account
//
// Sign-ups are closed in Supabase Auth: an invitation is the only way in.
// The link carries a one-time token that the welcome page exchanges for a
// session; the admin then chooses a password and turns on double authentication.
//
// Deploy (it checks its callers itself):
//   supabase functions deploy manage-admins --project-ref <ref> --no-verify-jwt
//   RESEND_API_KEY is already set for send-quote; reused here.

import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@^2.106.2'
import { isAdminRequest, isOwnerRequest } from '../_shared/admin-auth.ts'
import { DASHBOARD_WELCOME_PATH } from '../_shared/dashboard-paths.ts'
import { SITE_HOST, sendEmail } from '../_shared/email.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const PRODUCTION_ORIGIN = `https://${SITE_HOST}`
// The invitation link opens the site the owner invited from, if it is one of ours.
const SITE_ORIGINS = [PRODUCTION_ORIGIN, `https://www.${SITE_HOST}`, 'http://localhost:5180']
const LOGO = 'https://iksyoxumzctnwxeziiad.supabase.co/storage/v1/object/public/media/email-logo.png'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const EMAIL_ALREADY_REGISTERED = 'email_exists'

type LinkType = 'invite' | 'recovery'

interface AdminAccount {
  userId: string
  email: string
  role: 'owner' | 'admin'
  createdAt: string
  /** Has chosen a password and turned on double authentication. */
  isActive: boolean
}

class AccessDeniedError extends Error {}
class RequestError extends Error {}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    return json(await handle(req, await req.json()))
  } catch (error) {
    console.error('[manage-admins]', error)
    return json({ error: error instanceof Error ? error.message : String(error) }, statusOf(error))
  }
})

async function handle(req: Request, body: Record<string, unknown>): Promise<unknown> {
  const db = serviceClient()
  switch (body.action) {
    case 'list':
      await requireAccess(isAdminRequest(req))
      return { admins: await listAdmins(db), canManage: await isOwnerRequest(req) }
    case 'invite':
      await requireAccess(isOwnerRequest(req))
      return { admin: await inviteAdmin(db, emailOf(body.email), siteOriginOf(req)) }
    case 'remove':
      await requireAccess(isOwnerRequest(req))
      await removeAdmin(db, String(body.userId ?? ''))
      return { removed: true }
    default:
      throw new RequestError('Action inconnue : list, invite ou remove.')
  }
}

async function requireAccess(check: Promise<boolean>): Promise<void> {
  if (!(await check)) throw new AccessDeniedError('Accès refusé.')
}

async function listAdmins(db: SupabaseClient): Promise<AdminAccount[]> {
  const { data, error } = await db.from('admins').select('user_id, email, role, created_at').order('created_at')
  if (error) throw new Error(`Lecture des admins impossible : ${error.message}`)
  return Promise.all(
    data.map(async (row) => ({
      userId: row.user_id,
      email: row.email,
      role: row.role,
      createdAt: row.created_at,
      isActive: hasVerifiedFactor(await readUser(db, row.user_id)),
    })),
  )
}

async function inviteAdmin(db: SupabaseClient, email: string, siteOrigin: string): Promise<AdminAccount> {
  const { user, hashedToken, type } = await createSignInLink(db, email)
  const { error } = await db
    .from('admins')
    .upsert({ user_id: user.id, email }, { onConflict: 'user_id', ignoreDuplicates: true })
  if (error) throw new Error(`Ajout de ${email} impossible : ${error.message}`)

  const welcomeUrl = `${siteOrigin}${DASHBOARD_WELCOME_PATH}?${new URLSearchParams({ token_hash: hashedToken, type })}`
  await sendEmail(Deno.env.get('RESEND_API_KEY')!, buildInvitationEmail(email, welcomeUrl))

  const { data, error: readError } = await db.from('admins').select('role, created_at').eq('user_id', user.id).single()
  if (readError) throw new Error(`Lecture de ${email} impossible : ${readError.message}`)
  return { userId: user.id, email, role: data.role, createdAt: data.created_at, isActive: hasVerifiedFactor(user) }
}

/** A new address gets an invitation; an existing account (link resent) a password reset. */
async function createSignInLink(db: SupabaseClient, email: string) {
  const invitation = await generateLink(db, 'invite', email)
  if (invitation.error?.code !== EMAIL_ALREADY_REGISTERED) return unwrapLink(invitation, 'invite', email)
  return unwrapLink(await generateLink(db, 'recovery', email), 'recovery', email)
}

function generateLink(db: SupabaseClient, type: LinkType, email: string) {
  // `type` is narrowed per call: the SDK's overloads do not accept the union.
  return type === 'invite'
    ? db.auth.admin.generateLink({ type: 'invite', email })
    : db.auth.admin.generateLink({ type: 'recovery', email })
}

function unwrapLink(
  { data, error }: Awaited<ReturnType<typeof generateLink>>,
  type: LinkType,
  email: string,
): { user: User; hashedToken: string; type: LinkType } {
  if (error) throw new Error(`Lien de connexion pour ${email} impossible : ${error.message}`)
  return { user: data.user, hashedToken: data.properties.hashed_token, type }
}

async function removeAdmin(db: SupabaseClient, userId: string): Promise<void> {
  const { data, error } = await db.from('admins').select('role').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(`Lecture de l'admin impossible : ${error.message}`)
  if (!data) throw new RequestError('Cet admin n’existe pas.')
  if (data.role === 'owner') throw new RequestError('Le propriétaire ne peut pas être retiré.')

  const { error: deleteError } = await db.auth.admin.deleteUser(userId)
  if (deleteError) throw new Error(`Suppression du compte impossible : ${deleteError.message}`)
}

async function readUser(db: SupabaseClient, userId: string): Promise<User> {
  const { data, error } = await db.auth.admin.getUserById(userId)
  if (error) throw new Error(`Lecture du compte ${userId} impossible : ${error.message}`)
  return data.user
}

function hasVerifiedFactor(user: User): boolean {
  return (user.factors ?? []).some((factor) => factor.status === 'verified')
}

function emailOf(value: unknown): string {
  const email = String(value ?? '').trim().toLowerCase()
  if (!EMAIL_PATTERN.test(email)) throw new RequestError('Adresse e-mail invalide.')
  return email
}

function siteOriginOf(req: Request): string {
  const origin = req.headers.get('Origin') ?? ''
  return SITE_ORIGINS.includes(origin) ? origin : PRODUCTION_ORIGIN
}

function buildInvitationEmail(to: string, welcomeUrl: string) {
  return {
    to,
    subject: 'Votre accès au tableau de bord Nova Graphik',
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
    <div style="padding:28px;background:#ffffff;color:#0c1a1f;font-size:15px;line-height:1.55">
      <h2 style="color:#022c3d;margin:0 0 12px;font-size:20px">Vous avez accès au tableau de bord</h2>
      <p style="margin:0 0 12px">Nova Graphik vous invite à gérer le contenu du site ${SITE_HOST}.</p>
      <p style="margin:0 0 12px">Cliquez sur le bouton pour choisir votre mot de passe. Vous activerez ensuite la double authentification avec une application comme Google Authenticator.</p>
      <div style="margin:24px 0;text-align:center">
        <a href="${welcomeUrl}" style="display:inline-block;background:#022c3d;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;font-size:14px">Choisir mon mot de passe</a>
      </div>
      <p style="margin:0;color:#6b7d83;font-size:13px">Ce lien ne sert qu’une fois et expire rapidement. S’il ne marche plus, demandez une nouvelle invitation.</p>
    </div>
    <div style="background:#f1f5f4;padding:16px;text-align:center;color:#8aa1a4;font-size:11px">
      Vous n’attendiez pas cet e-mail ? Ignorez-le : sans ce lien, personne ne peut utiliser votre accès.
    </div>
  </div>
</body></html>`,
  }
}

function statusOf(error: unknown): number {
  if (error instanceof AccessDeniedError) return 403
  if (error instanceof RequestError) return 400
  return 500
}

/** Writes `admins` and manages accounts: callers are checked before any use. */
function serviceClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })
}
