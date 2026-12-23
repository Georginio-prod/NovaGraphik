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
 * Partners kept in the code, shown after the dashboard's. Their negative ids
 * never meet a stored row's.
 */
const CODE_PARTNERS: readonly Partner[] = [
  // The print shop Nova works with.
  { id: -100, name: 'J Group', logo_url: '/assets/partners/logo-j-group.webp', position: 0, visible: 1 },
]

/**
 * The partners to show: the dashboard's, then those of the code. A dashboard
 * partner of the same name takes the place of the code's. Nothing is added to an
 * empty list: the partners are not loaded yet.
 */
export function completePartners(stored: readonly Partner[]): Partner[] {
  if (!stored.length) return []
  const known = new Set(stored.map(({ name }) => partnerKey(name)))
  return [...stored, ...CODE_PARTNERS.filter(({ name }) => !known.has(partnerKey(name)))]
}

/**
 * Where a partner's logo leads: its website or social page, by partner name
 * (as partnerKey reads it). A partner missing here has a logo that is not a link.
 */
const PARTNER_LINKS: Record<string, string> = {
  [partnerKey('W3frame')]: 'https://www.w3frame.com/',
  [partnerKey('Yurimel kids')]: 'https://www.tiktok.com/@yurimelkids',
  [partnerKey('Tresse Alokpa')]: 'https://www.tiktok.com/@tresse_alokpa_mama',
  [partnerKey('Dely Beauty House')]: 'https://www.tiktok.com/@delybeautyhouse',
  [partnerKey('OuraGrove')]: 'https://ouragrove.io/',
}

/** The page a partner's logo opens, or null when we have none for it yet. */
export function partnerLink(name: string): string | null {
  return PARTNER_LINKS[partnerKey(name)] ?? null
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
