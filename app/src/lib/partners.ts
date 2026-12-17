import type { Partner, Testimonial } from '@/lib/api'

export type PartnerTestimonial = Pick<Testimonial, 'author_name' | 'author_role' | 'quote'>

export interface ShownTestimonial extends PartnerTestimonial {
  /** One per partner: the normalised partner name. */
  key: string
  /** The partner's logo, or '' when it has none. */
  logo: string
}

export type WallFiller = 'join' | 'count' | 'yours'

const FILLERS_BY_PRIORITY: WallFiller[] = ['join', 'count', 'yours']

/**
 * The tiles that complete the last row of a logo grid with `columns` columns,
 * so every row is full: « Devenir partenaire » first, then the partner count,
 * then « Votre logo ici ? ». They come out in reverse, so the call to action
 * always closes the grid. 10 logos in 4 columns → count, join.
 */
export function wallFillers(count: number, columns: number): WallFiller[] {
  const missing = (columns - (count % columns)) % columns
  return FILLERS_BY_PRIORITY.slice(0, missing).reverse()
}

/** « Pharmacie  Aurore » and « pharmacie aurore » name the same partner. */
export function partnerKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

/**
 * The testimonials of the Partenaires page, one per partner, each with its logo.
 * The built-in texts (in the code) come first, in their order. One written in
 * the dashboard under a partner's exact name replaces that partner's text, or
 * adds one for a partner the code does not have. A testimonial signed by
 * someone who is not a partner (like the template's fictional ones) is never
 * shown, nor a built-in one whose partner was removed.
 */
export function partnerTestimonials(
  builtIn: readonly PartnerTestimonial[],
  written: readonly PartnerTestimonial[],
  partners: readonly Pick<Partner, 'name' | 'logo_url'>[],
): ShownTestimonial[] {
  const logos = new Map(partners.map((partner) => [partnerKey(partner.name), partner.logo_url]))
  // Until the partners are known, the built-in texts show as they are.
  const isPartner = (key: string) => !partners.length || logos.has(key)
  const byPartner = new Map<string, PartnerTestimonial>()
  for (const testimonial of builtIn) byPartner.set(partnerKey(testimonial.author_name), testimonial)
  for (const testimonial of written) {
    const key = partnerKey(testimonial.author_name)
    if (key && logos.has(key)) byPartner.set(key, testimonial)
  }
  return [...byPartner]
    .filter(([key]) => isPartner(key))
    .map(([key, { author_name, author_role, quote }]) => ({ key, author_name, author_role, quote, logo: logos.get(key) ?? '' }))
}
