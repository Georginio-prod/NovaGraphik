<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, type PortfolioItem } from '@/lib/api'
import { readCache } from '@/lib/cache'
import { novaGrad } from '@/lib/gradients'
import { isVideoUrl, getMediaMeta, ratioCss } from '@/lib/media'
import { coverTransitionName, hasCaseStudy } from '@/lib/portfolio'
import { whatsappMessage } from '@/lib/whatsapp'
import { useServices } from '@/composables/useEditable'
import { useSeo } from '@/composables/useSeo'
import NContainer from '@/components/base/NContainer.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NCropFrame from '@/components/base/NCropFrame.vue'
import WhatsAppButton from '@/components/base/WhatsAppButton.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import MediaLightbox from '@/components/base/MediaLightbox.vue'
import VideoPlayer from '@/components/base/VideoPlayer.vue'

const route = useRoute()
const slug = computed(() => String(route.params.slug))

// Start from the cached portfolio list so the cover is on screen at once and
// the view transition can morph the clicked visual into it.
const cachedItem = (wanted: string) =>
  readCache<PortfolioItem[]>('portfolio:items')?.find((item) => item.slug === wanted) ?? null

const item = ref<PortfolioItem | null>(cachedItem(slug.value))
const loading = ref(true)
const notFound = ref(false)
const lightboxSrc = ref<string | null>(null)
const coverFailed = ref(false)

const { items: services, load: loadServices } = useServices()
const serviceTitle = computed(() => services.value.find((service) => service.id === item.value?.service_id)?.title ?? '')

const facts = computed(() =>
  [
    { label: 'Client', value: item.value?.client },
    { label: 'Service', value: serviceTitle.value },
    { label: 'Catégorie', value: item.value?.category },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value)),
)

const story = computed(() =>
  item.value && hasCaseStudy(item.value)
    ? [
        { title: 'Le besoin', text: item.value.need },
        { title: 'Notre réponse', text: item.value.answer },
        { title: 'Le résultat', text: item.value.result },
      ].filter(({ text }) => text.trim())
    : [],
)

useSeo({
  title: () => item.value?.title,
  description: () => item.value?.need || item.value?.description || undefined,
  image: () => item.value?.cover_image || undefined,
  noindex: () => notFound.value,
})

async function load(wanted: string) {
  loading.value = true
  notFound.value = false
  coverFailed.value = false
  item.value = cachedItem(wanted)
  try {
    const d = await api.get<{ item: PortfolioItem }>(`/portfolio/${wanted}`)
    item.value = d.item
  } catch {
    item.value = null
    notFound.value = true
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  load(slug.value)
  loadServices()
})
watch(slug, (next) => next && load(next))
</script>

<template>
  <div>
    <section class="bg-nova-paper">
      <NContainer>
        <div class="pt-10 tab:pt-14 pb-16 tab:pb-24">
          <RouterLink to="/portfolios" class="inline-flex items-center gap-2 text-fg-2 hover:text-fg-1 text-[14px] no-underline mb-10">
            <NIcon name="arrow-left" :size="15" /> Tous les projets
          </RouterLink>

          <h1 v-if="notFound" class="font-sans font-extrabold font-wide text-fg-1 text-4xl m-0">Réalisation introuvable</h1>

          <div v-else-if="item" class="grid grid-cols-1 desk:grid-cols-[minmax(0,560px)_1fr] gap-12 desk:gap-20 items-start">
            <NCropFrame class="mx-7 desk:mx-0">
              <img
                v-if="item.cover_image && !coverFailed"
                :src="item.cover_image"
                :alt="item.title"
                class="block w-full aspect-square object-cover"
                :style="{ viewTransitionName: coverTransitionName(item.slug) }"
                @error="coverFailed = true"
              />
              <div v-else class="aspect-square" :style="{ background: novaGrad(item.id) }" />
            </NCropFrame>

            <div>
              <p class="text-[15px] text-fg-2 m-0 mb-4">
                Travaux / <span class="text-nova-teal dark:text-nova-teal-soft font-semibold">{{ serviceTitle || item.category }}</span>
              </p>
              <h1 class="font-sans font-extrabold font-wide text-[clamp(32px,4vw,50px)] leading-[1.05] tracking-tight text-fg-1 m-0 mb-7">
                {{ item.title }}
              </h1>

              <dl v-if="facts.length" class="flex flex-wrap gap-x-12 gap-y-3 py-4 border-y border-line m-0 mb-8">
                <div v-for="fact in facts" :key="fact.label">
                  <dt class="text-[13px] text-fg-2">{{ fact.label }}</dt>
                  <dd class="text-[16px] font-semibold text-fg-1 m-0">{{ fact.value }}</dd>
                </div>
              </dl>

              <div v-if="story.length" class="flex flex-col gap-6">
                <div v-for="part in story" :key="part.title">
                  <h2 class="text-[16px] font-bold text-fg-1 m-0 mb-1">{{ part.title }}</h2>
                  <p class="font-display text-[22px] leading-[1.45] text-fg-2 m-0 max-w-[600px] whitespace-pre-line">{{ part.text }}</p>
                </div>
              </div>
              <p v-else-if="item.description" class="font-display text-[22px] leading-[1.45] text-fg-2 m-0 max-w-[600px] whitespace-pre-line">
                {{ item.description }}
              </p>

              <div class="flex flex-wrap gap-3 mt-10">
                <WhatsAppButton :message="whatsappMessage.project(item.title)" source="project_page">
                  Un projet similaire ? Écrivez-nous
                </WhatsAppButton>
                <a
                  v-if="item.external_url"
                  :href="item.external_url"
                  target="_blank"
                  rel="noopener"
                  class="font-sans font-semibold text-[14px] h-11 px-5 rounded-sm inline-flex items-center gap-2 no-underline bg-nova-navy text-white hover:bg-nova-navy-700"
                >
                  Voir le projet en ligne
                  <NIcon name="arrow-up-right" :size="16" />
                </a>
                <NButton variant="ghost" to="/estimer">Estimer un projet similaire</NButton>
              </div>
            </div>
          </div>
        </div>
      </NContainer>
    </section>

    <section v-if="item && item.images && item.images.length" class="pb-16 tab:pb-24 bg-nova-paper">
      <NContainer>
        <div class="grid grid-cols-2 tab:grid-cols-3 gap-[18px]">
          <template v-for="(media, i) in item.images" :key="i">
            <div
              v-if="isVideoUrl(media)"
              v-reveal="(i % 3) * 60"
              class="group relative w-full self-start overflow-hidden rounded-lg border border-line bg-black"
              :style="{ aspectRatio: ratioCss(getMediaMeta(media).ratio), maxHeight: '600px' }"
            >
              <VideoPlayer :src="media" class="h-full w-full" />
              <button
                type="button"
                class="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[rgba(2,44,61,0.85)] px-3 py-1.5 text-[12px] font-semibold text-white opacity-0 transition-opacity duration-nova group-hover:opacity-100 focus-visible:opacity-100"
                @click="lightboxSrc = media"
              >
                Agrandir <NIcon name="arrow-up-right" :size="13" color="#0cf25d" />
              </button>
            </div>
            <button
              v-else
              type="button"
              v-reveal="(i % 3) * 60"
              class="group relative block h-[240px] w-full cursor-pointer self-start overflow-hidden rounded-lg border border-line p-0"
              :style="{ background: novaGrad(i) }"
              :aria-label="`Agrandir l'image ${i + 1}`"
              @click="lightboxSrc = media"
            >
              <img :src="media" alt="" class="h-full w-full object-cover" @error="($event.target as HTMLImageElement).style.display = 'none'" />
            </button>
          </template>
        </div>
      </NContainer>
    </section>

    <CtaBand />

    <MediaLightbox v-if="lightboxSrc" :src="lightboxSrc" @close="lightboxSrc = null" />
  </div>
</template>
