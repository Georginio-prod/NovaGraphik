import type { Partner, Testimonial } from '@/lib/api'

export type PartnerTestimonial = Pick<Testimonial, 'author_name' | 'author_role' | 'quote'>

export interface ShownTestimonial extends PartnerTestimonial {
  /** One per partner: the normalised partner name. */
  key: string
  /** The partner's logo, or '' when it has none. */
  logo: string
}

/**
 * How many columns, between `min` and `max`, lay out `count` logos with the
 * last row as full as possible: 10 logos → 5 + 5 rather than 4 + 4 + 2. On a
 * tie, the most columns win (smaller tiles, fewer rows).
 */
export function balancedColumns(count: number, min: number, max: number): number {
  let best = max
  let fewestEmpty = Infinity
  for (let columns = max; columns >= min; columns--) {
    const empty = (columns - (count % columns)) % columns
    if (empty < fewestEmpty) {
      best = columns
      fewestEmpty = empty
    }
  }
  return best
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
