import type { Partner } from '@/lib/api'

/** « Pharmacie  Aurore » and « pharmacie aurore » name the same partner. */
export function partnerKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
}

/**
 * Logo of the partner a testimonial is signed by, matched on the name, or ''
 * when the author is not one of the partners (or has no logo).
 */
export function partnerLogoFor(authorName: string, partners: Pick<Partner, 'name' | 'logo_url'>[]): string {
  const key = partnerKey(authorName)
  if (!key) return ''
  return partners.find((partner) => partnerKey(partner.name) === key)?.logo_url ?? ''
}
