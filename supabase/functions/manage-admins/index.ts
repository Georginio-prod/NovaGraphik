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
import { loadHeaderImages } from '../_shared/email-images.ts'
import { buildInvitationEmail } from './invitation-email.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const PRODUCTION_ORIGIN = `https://${SITE_HOST}`
// The invitation link opens the site the owner invited from, if it is one of ours.
const SITE_ORIGINS = [PRODUCTION_ORIGIN, `https://www.${SITE_HOST}`, 'http://localhost:5180']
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
  await sendEmail(Deno.env.get('RESEND_API_KEY')!, buildInvitationEmail(email, welcomeUrl), await loadHeaderImages())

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
