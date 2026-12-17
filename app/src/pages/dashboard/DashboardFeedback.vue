<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useFeedbackInbox } from '@/composables/useFeedbackInbox'
import { track } from '@/lib/analytics'
import type { Feedback } from '@/lib/api'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'

// The messages from « Donnez-nous votre avis » (page Partenaires). Each one is
// also emailed to contact@novagraphikvisu.com. Publishing shows it under the
// form, with the visitor's name or anonymously, as they chose; e-mail and phone
// stay here, never on the site.
const { items, loading, error, pendingCount, load, setPublished, setHandled, remove } = useFeedbackInbox()
onMounted(load)

type Filter = 'pending' | 'published' | 'all'
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'pending', label: 'À traiter' },
  { key: 'published', label: 'Publiés' },
  { key: 'all', label: 'Tous' },
]
const MATCHES_FILTER: Record<Filter, (feedback: Feedback) => boolean> = {
  pending: (feedback) => !feedback.handled,
  published: (feedback) => Boolean(feedback.visible),
  all: () => true,
}
const TOPICS: Record<Feedback['topic'], { label: string; icon: string }> = {
  site: { label: 'Le site web', icon: 'monitor' },
  services: { label: 'Nos prestations', icon: 'briefcase' },
  other: { label: 'Autre chose', icon: 'lightbulb' },
}

const filter = ref<Filter>('pending')
const shownFeedback = computed(() => items.value.filter(MATCHES_FILTER[filter.value]))
const publishedCount = computed(() => items.value.filter(MATCHES_FILTER.published).length)
const countOf = (key: Filter) => ({ pending: pendingCount.value, published: publishedCount.value, all: items.value.length })[key]

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** « +228 90 12 34 56 » → « 22890123456 », as wa.me expects it. */
function whatsappNumber(phone: string) {
  return phone.replace(/\D/g, '')
}

function statusOf({ visible, handled }: Feedback) {
  if (visible) return { label: 'Publié', tone: 'bg-ok/15 text-ok' }
  if (handled) return { label: 'Traité, non publié', tone: 'bg-nova-fog text-fg-3' }
  return { label: 'À traiter', tone: 'bg-warn/15 text-warn' }
}

async function togglePublished({ id, visible, topic, show_name }: Feedback) {
  const isPublishing = !visible
  const saved = await setPublished(id, isPublishing)
  if (saved && isPublishing) track('admin_feedback_published', { topic, named: show_name })
}

async function toggleHandled({ id, handled, topic }: Feedback) {
  const isHandling = !handled
  const saved = await setHandled(id, isHandling)
  if (saved && isHandling) track('admin_feedback_handled', { topic })
}

async function confirmRemove({ id, name }: Feedback) {
  if (window.confirm(`Supprimer définitivement le retour${name ? ` de ${name}` : ''} ?`)) await remove(id)
}
</script>

<template>
  <div class="flex justify-between items-center mb-1.5 gap-4">
    <div>
      <NEyebrow>Tableau de bord</NEyebrow>
      <h1 class="font-display text-[32px] font-semibold mt-1.5 mb-0 text-fg-1">Retours visiteurs</h1>
    </div>
    <span v-if="pendingCount" class="rounded-full bg-nova-lime/20 text-nova-green text-[12px] font-bold px-3 py-1">
      {{ pendingCount }} à traiter
    </span>
  </div>
  <p class="text-[13.5px] text-fg-3 my-1 mb-[22px] max-w-[720px]">
    Les messages laissés dans « Donnez-nous votre avis » (page Partenaires), aussi reçus par e-mail sur contact@novagraphikvisu.com.
    Relisez-les puis publiez ceux qui peuvent l’être : ils s’affichent sous le formulaire, avec le nom du visiteur ou anonymement,
    selon son choix. L’e-mail et le téléphone ne sont jamais publiés.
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
  <p v-else-if="!shownFeedback.length" class="text-fg-3 bg-nova-surface border border-line rounded-lg p-8 text-center">
    {{ { pending: 'Aucun retour à traiter.', published: 'Aucun retour publié pour le moment.', all: 'Aucun retour pour le moment.' }[filter] }}
  </p>

  <div v-else class="grid gap-3.5 desk:grid-cols-2 items-start">
    <article
      v-for="feedback in shownFeedback"
      :key="feedback.id"
      class="bg-nova-surface border rounded-lg p-5 shadow-nova-xs flex flex-col gap-3"
      :class="feedback.handled ? 'border-line' : 'border-nova-teal/40'"
    >
      <header class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="inline-flex items-center gap-1.5 text-[12px] font-semibold text-nova-teal">
            <NIcon :name="TOPICS[feedback.topic].icon" :size="14" />
            {{ TOPICS[feedback.topic].label }}
          </div>
          <div class="text-[12.5px] text-fg-3 mt-0.5">{{ fmtDate(feedback.created_at) }}</div>
        </div>
        <span class="rounded-full text-[10.5px] font-bold px-2 py-0.5 shrink-0" :class="statusOf(feedback).tone">
          {{ statusOf(feedback).label }}
        </span>
      </header>

      <p class="m-0 text-[14px] leading-relaxed text-fg-1 whitespace-pre-line">{{ feedback.message }}</p>

      <div class="flex items-center gap-1.5 text-[12.5px] text-fg-2">
        <NIcon :name="feedback.show_name ? 'user' : 'eye-off'" :size="14" />
        <span>
          Souhaite être publié
          <strong class="text-fg-1">{{ feedback.show_name ? `avec son nom (${feedback.public_name || feedback.name})` : 'anonymement' }}</strong>
        </span>
      </div>

      <div class="rounded-md bg-nova-fog px-3.5 py-3 text-[13px] flex flex-col gap-1.5">
        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold text-fg-1">{{ feedback.name || 'Nom non renseigné' }}</span>
          <span class="text-[11px] text-fg-3">Privé, jamais publié</span>
        </div>
        <a
          v-if="feedback.email"
          :href="`mailto:${feedback.email}`"
          class="inline-flex items-center gap-1.5 text-nova-teal no-underline hover:underline break-all"
        >
          <NIcon name="mail" :size="14" /> {{ feedback.email }}
        </a>
        <div v-if="feedback.phone" class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a :href="`tel:${feedback.phone.replace(/\s/g, '')}`" class="inline-flex items-center gap-1.5 text-nova-teal no-underline hover:underline">
            <NIcon name="phone" :size="14" /> {{ feedback.phone }}
          </a>
          <a
            :href="`https://wa.me/${whatsappNumber(feedback.phone)}`"
            target="_blank"
            rel="noopener"
            class="text-[12px] font-semibold text-nova-green no-underline hover:underline"
          >WhatsApp</a>
        </div>
        <div v-if="!feedback.email && !feedback.phone" class="text-fg-3">Pas de contact : aucune réponse attendue.</div>
      </div>

      <footer class="flex flex-wrap items-center gap-2 pt-3 border-t border-line">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-sm border px-3.5 py-2 text-[12.5px] font-semibold transition-[border-color,background,color] duration-nova"
          :class="
            feedback.visible
              ? 'border-line-strong text-fg-2 hover:border-nova-navy'
              : 'border-nova-lime bg-nova-lime text-[#042b16] hover:brightness-105'
          "
          @click="togglePublished(feedback)"
        >
          <NIcon :name="feedback.visible ? 'eye-off' : 'eye'" :size="15" />
          {{ feedback.visible ? 'Retirer du site' : 'Publier sur le site' }}
        </button>
        <button
          v-if="!feedback.visible"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-sm border border-line-strong px-3.5 py-2 text-[12.5px] font-semibold text-fg-2 transition-[border-color] duration-nova hover:border-nova-navy"
          @click="toggleHandled(feedback)"
        >
          <NIcon :name="feedback.handled ? 'refresh-cw' : 'check'" :size="15" />
          {{ feedback.handled ? 'Remettre à traiter' : 'Traité sans publier' }}
        </button>
        <button type="button" class="ml-auto p-2 text-fg-3 hover:text-err" title="Supprimer" @click="confirmRemove(feedback)">
          <NIcon name="trash-2" :size="16" />
        </button>
      </footer>
    </article>
  </div>
</template>
