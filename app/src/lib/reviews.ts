import { supabase } from '@/lib/supabase'
import type { NewReview, Review } from '@/lib/api'

export const MAX_RATING = 5
export const NAME_LENGTH = { min: 2, max: 80 }
export const ROLE_MAX_LENGTH = 80
export const MESSAGE_LENGTH = { min: 10, max: 1000 }

export type ReviewField = 'author_name' | 'rating' | 'message'

/**
 * Saves a visitor's review. It stays hidden until the admin publishes it from
 * /espace-nova/avis (the database refuses any other column from a visitor).
 */
export async function submitReview(review: NewReview): Promise<void> {
  const { error } = await supabase.from('reviews').insert(cleanReview(review))
  if (error) throw new Error(`Avis de « ${review.author_name} » non enregistré : ${error.message}`)
}

export function cleanReview({ author_name, author_role, rating, message }: NewReview): NewReview {
  return { author_name: author_name.trim(), author_role: author_role.trim(), rating, message: message.trim() }
}

/** The fields of the form that are not filled in as the database expects. */
export function invalidReviewFields(review: NewReview): ReviewField[] {
  const { author_name, rating, message } = cleanReview(review)
  const invalid: ReviewField[] = []
  if (!isLengthBetween(author_name, NAME_LENGTH)) invalid.push('author_name')
  if (!Number.isInteger(rating) || rating < 1 || rating > MAX_RATING) invalid.push('rating')
  if (!isLengthBetween(message, MESSAGE_LENGTH)) invalid.push('message')
  return invalid
}

function isLengthBetween(text: string, { min, max }: { min: number; max: number }): boolean {
  return text.length >= min && text.length <= max
}

/** Mean of the ratings, rounded to one decimal; 0 without reviews. */
export function averageRating(reviews: Pick<Review, 'rating'>[]): number {
  if (!reviews.length) return 0
  const total = reviews.reduce((sum, { rating }) => sum + rating, 0)
  return Math.round((total / reviews.length) * 10) / 10
}

/** « Afi Mensah » → « AM », « nova » → « N ». */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const firstAndLast = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return firstAndLast.map((word) => word.charAt(0).toUpperCase()).join('')
}

/**
 * Steps to turn from `from` to `to` on a ring of `count` places, the short way
 * round: negative turns back. Keeps a rotating pointer from spinning a full lap.
 */
export function shortestTurn(from: number, to: number, count: number): number {
  if (count <= 0) return 0
  const forward = (((to - from) % count) + count) % count
  return forward > count / 2 ? forward - count : forward
}
