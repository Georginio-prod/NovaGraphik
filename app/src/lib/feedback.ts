import { supabase } from '@/lib/supabase'
import { sendToNovaInbox } from '@/lib/formSubmit'
import type { NewFeedback, PublicFeedback } from '@/lib/api'

export const FEEDBACK_TOPICS = ['site', 'services', 'other'] as const
export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number]

export const FEEDBACK_MESSAGE_LENGTH = { min: 10, max: 1000 }
export const FEEDBACK_NAME_LENGTH = { min: 2, max: 80 }
export const FEEDBACK_EMAIL_MAX_LENGTH = 160
/** How many published feedbacks the page loads (it shows a few, then more on demand). */
export const PUBLISHED_FEEDBACK_LIMIT = 24

export type FeedbackField = 'message' | 'name' | 'email'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const TOPIC_LABELS: Record<FeedbackTopic, string> = { site: 'Le site web', services: 'Nos prestations', other: 'Autre chose' }

/**
 * Sends a visitor's feedback two ways at once: emailed to
 * contact@novagraphikvisu.com and saved for /espace-nova/retours (where the admin
 * publishes it, once the `feedback` table exists). It only fails if both fail,
 * so a message is never lost to one broken channel. Resolves to whether it was
 * saved, i.e. whether it can be published.
 */
export async function submitFeedback(feedback: NewFeedback): Promise<{ saved: boolean }> {
  const clean = cleanFeedback(feedback)
  const [saved, emailed] = await Promise.allSettled([saveFeedback(clean), emailFeedback(clean)])
  if (saved.status === 'rejected' && emailed.status === 'rejected') {
    throw new AggregateError([saved.reason, emailed.reason], 'Retour non envoyé')
  }
  return { saved: saved.status === 'fulfilled' }
}

async function saveFeedback(feedback: NewFeedback): Promise<void> {
  const { error } = await supabase.from('feedback').insert(feedback)
  if (error) throw new Error(`Retour non enregistré : ${error.message}`)
}

/** Branded email through the `send-feedback` Edge Function, FormSubmit if it is unreachable. */
async function emailFeedback(feedback: NewFeedback): Promise<void> {
  try {
    const { data, error } = await supabase.functions.invoke('send-feedback', { body: feedback })
    if (error || !(data as { ok?: boolean } | null)?.ok) throw error ?? new Error('send-feedback a refusé le retour')
  } catch (functionError) {
    await sendToNovaInbox(formSubmitFields(feedback)).catch((fallbackError: unknown) => {
      throw new AggregateError([functionError, fallbackError], 'Retour non envoyé par e-mail')
    })
  }
}

export function formSubmitFields({ topic, message, name, email, phone, show_name }: NewFeedback): Record<string, string> {
  const fields: Record<string, string> = {
    Sujet: TOPIC_LABELS[topic],
    Publication: show_name ? `Avec son nom (${name})` : 'Anonyme',
    Message: message,
    Nom: name || 'Non renseigné',
    Email: email || 'Non renseigné',
    'Téléphone': phone || 'Non renseigné',
    _subject: `Nouvel avis sur le site : ${TOPIC_LABELS[topic]}`,
  }
  if (email) fields._replyto = email
  return fields
}

/** The feedback the admin has published, newest first: public columns only. */
export async function loadPublishedFeedback(): Promise<PublicFeedback[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select('id, topic, message, public_name, created_at')
    .eq('visible', 1)
    .order('created_at', { ascending: false })
    .limit(PUBLISHED_FEEDBACK_LIMIT)
  if (error) throw new Error(`Retours publiés non chargés : ${error.message}`)
  return (data ?? []) as PublicFeedback[]
}

export function cleanFeedback({ topic, message, name, email, phone, show_name }: NewFeedback): NewFeedback {
  return { topic, message: message.trim(), name: name.trim(), email: email.trim(), phone: phone.trim(), show_name }
}

/** The fields not filled in as the database expects. The name is only required to publish with it. */
export function invalidFeedbackFields(feedback: NewFeedback): FeedbackField[] {
  const { message, name, email, show_name } = cleanFeedback(feedback)
  const invalid: FeedbackField[] = []
  if (!isLengthBetween(message, FEEDBACK_MESSAGE_LENGTH)) invalid.push('message')
  if (show_name ? !isLengthBetween(name, FEEDBACK_NAME_LENGTH) : name.length > FEEDBACK_NAME_LENGTH.max) invalid.push('name')
  if (email && (!EMAIL_PATTERN.test(email) || email.length > FEEDBACK_EMAIL_MAX_LENGTH)) invalid.push('email')
  return invalid
}

/** Whether the visitor left a way to answer them. */
export function wantsReply({ email, phone }: Pick<NewFeedback, 'email' | 'phone'>): boolean {
  return Boolean(email.trim() || phone.trim())
}

function isLengthBetween(text: string, { min, max }: { min: number; max: number }): boolean {
  return text.length >= min && text.length <= max
}
