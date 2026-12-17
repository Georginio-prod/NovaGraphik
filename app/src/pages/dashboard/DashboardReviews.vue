<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useReviewInbox } from '@/composables/useReviewInbox'
import { MAX_RATING } from '@/lib/reviews'
import { track } from '@/lib/analytics'
import type { Review } from '@/lib/api'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'

const { items, loading, error, pendingCount, load, setPublished, remove } = useReviewInbox()
onMounted(load)

type Filter = 'pending' | 'published' | 'all'
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'pending', label: 'À valider' },
  { key: 'published', label: 'Publiés' },
  { key: 'all', label: 'Tous' },
]
const MATCHES_FILTER: Record<Filter, (review: Review) => boolean> = {
  pending: (review) => !review.visible,
  published: (review) => Boolean(review.visible),
  all: () => true,
}
const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1)

const filter = ref<Filter>('pending')
const shownReviews = computed(() => items.value.filter(MATCHES_FILTER[filter.value]))
const publishedCount = computed(() => items.value.length - pendingCount.value)
const countOf = (key: Filter) => ({ pending: pendingCount.value, published: publishedCount.value, all: items.value.length })[key]

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

async function togglePublished({ id, visible, rating }: Review) {
  const isPublishing = !visible
  const saved = await setPublished(id, isPublishing)
  if (saved && isPublishing) track('admin_review_published', { rating })
}

async function confirmRemove({ id, author_name }: Review) {
  if (window.confirm(`Supprimer définitivement l’avis de ${author_name} ?`)) await remove(id)
}
</script>

<template>
  <div class="flex justify-between items-center mb-1.5 gap-4">
    <div>
      <NEyebrow>Tableau de bord</NEyebrow>
      <h1 class="font-display text-[32px] font-semibold mt-1.5 mb-0 text-fg-1">Avis clients</h1>
    </div>
    <span v-if="pendingCount" class="rounded-full bg-nova-lime/20 text-nova-green text-[12px] font-bold px-3 py-1">
      {{ pendingCount }} à valider
    </span>
  </div>
  <p class="text-[13.5px] text-fg-3 my-1 mb-[22px] max-w-[720px]">
    Les avis laissés par les visiteurs arrivent ici, masqués. Publiez ceux que vous voulez montrer : les 12 plus récents
    tournent sur la boussole de la page d’accueil, traduits en anglais automatiquement.
  </p>

  <div class="flex gap-2 mb-5 flex-wrap">
    <button
      v-for="{ key, label } in FILTERS"
      :key="key"
      type="button"
      class="rounded-sm border px-3.5 py-2 text-[12.5px] font-semibold transition-[border-color,background,color] duration-nova"
      :class="filter === key ? 'bg-nova-navy text-white border-nova-navy' : 'bg-nova-surface text-fg-2 border-line-strong hover:border-nova-navy'"
      @click="filter = key"
    >
      {{ label }} <span class="opacity-60 tabular-nums">{{ countOf(key) }}</span>
    </button>
  </div>

  <p v-if="error" class="text-err text-[13px] mb-4">{{ error }}</p>
  <p v-if="loading" class="text-fg-3">Chargement…</p>
  <p v-else-if="!shownReviews.length" class="text-fg-3 bg-nova-surface border border-line rounded-lg p-8 text-center">
    {{ filter === 'pending' ? 'Aucun avis en attente.' : 'Aucun avis pour le moment.' }}
  </p>

  <div v-else class="grid gap-3.5 desk:grid-cols-2 items-start">
    <article
      v-for="review in shownReviews"
      :key="review.id"
      class="bg-nova-surface border rounded-lg p-5 shadow-nova-xs flex flex-col gap-3"
      :class="review.visible ? 'border-nova-teal/40' : 'border-line'"
    >
      <header class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="font-semibold text-fg-1 text-[15px] truncate">{{ review.author_name }}</div>
          <div class="text-[12.5px] text-fg-3 truncate">
            <template v-if="review.author_role">{{ review.author_role }} · </template>{{ fmtDate(review.created_at) }}
          </div>
        </div>
        <span
          class="rounded-full text-[10.5px] font-bold px-2 py-0.5 shrink-0"
          :class="review.visible ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'"
        >{{ review.visible ? 'Publié' : 'À valider' }}</span>
      </header>

      <div class="flex gap-0.5 text-warn" :aria-label="`${review.rating} étoiles sur 5`">
        <NIcon
          v-for="star in STARS"
          :key="star"
          name="star"
          :size="15"
          :class="star <= review.rating ? 'fill-current' : 'text-line-strong'"
        />
      </div>

      <p class="m-0 text-[14px] leading-relaxed text-fg-1 whitespace-pre-line">{{ review.message }}</p>

      <footer class="flex items-center gap-2 pt-3 border-t border-line">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-sm border px-3.5 py-2 text-[12.5px] font-semibold transition-[border-color,background,color] duration-nova"
          :class="
            review.visible
              ? 'border-line-strong text-fg-2 hover:border-nova-navy'
              : 'border-nova-lime bg-nova-lime text-[#042b16] hover:brightness-105'
          "
          @click="togglePublished(review)"
        >
          <NIcon :name="review.visible ? 'eye-off' : 'eye'" :size="15" />
          {{ review.visible ? 'Retirer du site' : 'Publier sur le site' }}
        </button>
        <button type="button" class="ml-auto p-2 text-fg-3 hover:text-err" title="Supprimer" @click="confirmRemove(review)">
          <NIcon name="trash-2" :size="16" />
        </button>
      </footer>
    </article>
  </div>
</template>
