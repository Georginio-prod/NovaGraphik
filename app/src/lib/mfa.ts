import type { Factor } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

// Double authentication of the dashboard: a 6-digit code from an
// authenticator app (TOTP). The only place that talks to Supabase's MFA API.

/** Shown in the admin's authenticator app next to the codes. */
const ISSUER = 'Nova Graphik'
const WRONG_CODE = 'Code incorrect ou expiré. Saisissez le code affiché en ce moment.'

export interface AssuranceLevels {
  /** The session has passed double authentication. */
  isVerified: boolean
  /** The account has turned double authentication on. */
  isEnrolled: boolean
}

export interface TotpEnrollment {
  factorId: string
  /** SVG image of the QR code, as a data URL. */
  qrCode: string
  /** The same key as the QR code, to type in when the camera cannot scan. */
  secret: string
}

export async function readAssuranceLevels(): Promise<AssuranceLevels> {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (error) throw new Error(`Lecture de la session impossible : ${error.message}`)
  return { isVerified: data.currentLevel === 'aal2', isEnrolled: data.nextLevel === 'aal2' }
}

/** Starts over: a QR code scanned but never confirmed is dropped first. */
export async function startTotpEnrollment(): Promise<TotpEnrollment> {
  await Promise.all((await listTotpFactors()).filter(isUnverified).map(unenroll))
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: ISSUER, friendlyName: ISSUER })
  if (error) throw new Error(`Activation impossible : ${error.message}`)
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret }
}

/** Confirms the enrollment with a first code: the session then counts as verified. */
export async function confirmTotpEnrollment(factorId: string, code: string): Promise<void> {
  await checkCode(factorId, code)
}

export async function verifyTotpCode(code: string): Promise<void> {
  const factor = (await listTotpFactors()).find((candidate) => !isUnverified(candidate))
  if (!factor) throw new Error('Aucune application d’authentification n’est liée à ce compte.')
  await checkCode(factor.id, code)
}

async function checkCode(factorId: string, code: string): Promise<void> {
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code })
  if (error) throw new Error(WRONG_CODE)
}

async function listTotpFactors(): Promise<Factor[]> {
  const { data, error } = await supabase.auth.mfa.listFactors()
  if (error) throw new Error(`Lecture de la double authentification impossible : ${error.message}`)
  return data.all.filter((factor) => factor.factor_type === 'totp')
}

function isUnverified(factor: Factor): boolean {
  return factor.status === 'unverified'
}

async function unenroll(factor: Factor): Promise<void> {
  const { error } = await supabase.auth.mfa.unenroll({ factorId: factor.id })
  if (error) throw new Error(`Nettoyage de l’ancienne activation impossible : ${error.message}`)
}
