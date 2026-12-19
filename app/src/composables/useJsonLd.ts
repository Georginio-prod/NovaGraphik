import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useHead } from '@unhead/vue'
import type { JsonLd } from '@/lib/seo'

/** Adds structured data to the page; nothing while the getter returns undefined (content still loading). */
export function useJsonLd(data: MaybeRefOrGetter<JsonLd | undefined>): void {
  const script = computed(() => {
    const jsonLd = toValue(data)
    return jsonLd ? [{ type: 'application/ld+json' as const, innerHTML: JSON.stringify(jsonLd) }] : []
  })
  useHead({ script })
}
