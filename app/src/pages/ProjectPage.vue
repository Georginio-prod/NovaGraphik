<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, type PortfolioItem } from '@/lib/api'
import { novaGrad } from '@/lib/gradients'
import { isVideoUrl, getMediaMeta, ratioCss } from '@/lib/media'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import NotFoundHero from '@/components/sections/NotFoundHero.vue'
import MediaLightbox from '@/components/base/MediaLightbox.vue'
import VideoPlayer from '@/components/base/VideoPlayer.vue'
import { useJsonLd } from '@/composables/useJsonLd'
import { useSeo } from '@/composables/useSeo'
import { breadcrumbJsonLd } from '@/lib/seo'
import { useI18n, useLocalizedRow } from '@/i18n'

const route = useRoute()
const { t, localePath } = useI18n()
const row = ref<PortfolioItem | null>(null)
const item = useLocalizedRow(row)
const loading = ref(true)
const notFound = ref(false)

useSeo({
  title: () => item.value?.title,
  description: () => item.value?.description || undefined,
  image: () => item.value?.cover_image || undefined,
  noindex: () => notFound.value,
})
useJsonLd(() =>
  item.value
    ? breadcrumbJsonLd([
        { name: t.value.nav.home, path: localePath('/') },
        { name: t.value.nav.labels['/portfolios'], path: localePath('/portfolios') },
        { name: item.value.title, path: route.path },
      ])
    : undefined,
)
const lightboxSrc = ref<string | null>(null)
const coverFailed = ref(false)

async function load(slug: string) {
  loading.value = true
  notFound.value = false
  row.value = null
  coverFailed.value = false
  try {
    const d = await api.get<{ item: PortfolioItem }>(`/portfolio/${slug}`)
    row.value = d.item
  } catch {
    notFound.value = true
  } finally {
    loading.value = false
  }
}
onMounted(() => load(String(route.params.slug)))
watch(() => route.params.slug, (s) => s && load(String(s)))
</script>

<template>
  <div>
    <NotFoundHero v-if="notFound" content="project" />
    <section v-else class="bg-nova-navy-900 relative overflow-hidden">
      <img src="/assets/compass-mark-white.png" alt="" class="absolute -right-[60px] -top-[60px] w-[320px] opacity-[0.08] pointer-events-none" />
      <NContainer>
        <div class="py-12 tab:py-16 relative">
          <RouterLink :to="localePath('/portfolios')" class="inline-flex items-center gap-2 text-fg-on-dark-2 hover:text-white text-[13px] no-underline mb-6">
            <NIcon name="arrow-left" :size="15" /> {{ t.project.back }}
          </RouterLink>
          <template v-if="item">
            <NEyebrow on-dark class="mb-3">{{ item.category }}</NEyebrow>
            <h1 class="font-display font-semibold text-white text-[clamp(36px,5vw,64px)] leading-[1.05] m-0 max-w-[760px]">{{ item.title }}</h1>
          </template>
        </div>
      </NContainer>
    </section>

    <section v-if="item" class="py-12 tab:py-16 bg-nova-paper">
      <NContainer>
        <div class="rounded-xl overflow-hidden border border-line">
          <img
            v-if="item.cover_image && !coverFailed"
            :src="item.cover_image"
            :alt="item.title"
            class="w-full max-h-[520px] object-cover block"
            @error="coverFailed = true"
          />
          <div v-else class="h-[320px]" :style="{ background: novaGrad(item.id) }" />
        </div>

        <p v-if="item.description" class="text-[17px] leading-relaxed text-fg-2 max-w-[760px] mt-10 whitespace-pre-line">
          {{ item.description }}
        </p>

        <div v-if="item.images && item.images.length" class="grid grid-cols-2 tab:grid-cols-3 gap-[18px] mt-10">
          <template v-for="(media, i) in item.images" :key="i">
            <!-- Video: shown in its chosen format, with an enlarge button -->
            <div
              v-if="isVideoUrl(media)"
              v-reveal="(i % 3) * 60"
              class="group relative w-full self-start overflow-hidden rounded-lg border border-line bg-black"
              :style="{ aspectRatio: ratioCss(getMediaMeta(media).ratio), maxHeight: '600px' }"
            >
              <VideoPlayer :src="media" class="h-full w-full" />
              <button
                type="button"
                class="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[rgba(2,44,61,0.85)] px-3 py-1.5 font-glyphic text-[10px] uppercase tracking-[0.18em] text-white opacity-0 transition-opacity duration-nova group-hover:opacity-100"
                @click="lightboxSrc = media"
              >
                {{ t.common.enlarge }} <NIcon name="arrow-up-right" :size="13" color="#0cf25d" />
              </button>
            </div>
            <!-- Image: click to enlarge -->
            <button
              v-else
              type="button"
              v-reveal="(i % 3) * 60"
              class="group relative block h-[240px] w-full cursor-pointer self-start overflow-hidden rounded-lg border border-line p-0"
              :style="{ background: novaGrad(i) }"
              @click="lightboxSrc = media"
            >
              <img :src="media" :alt="`${item.title} (${i + 1})`" class="h-full w-full object-cover transition-transform duration-nova ease-nova group-hover:scale-105" @error="($event.target as HTMLImageElement).style.display = 'none'" />
              <span class="absolute inset-0 grid place-items-center bg-[rgba(2,44,61,0.55)] opacity-0 transition-opacity duration-nova group-hover:opacity-100">
                <span class="inline-flex items-center gap-2 font-glyphic text-xs uppercase tracking-[0.18em] text-white">
                  {{ t.common.enlarge }} <NIcon name="arrow-up-right" :size="16" color="#0cf25d" />
                </span>
              </span>
            </button>
          </template>
        </div>

        <div class="mt-12 flex flex-wrap gap-3">
          <a
            v-if="item.external_url"
            :href="item.external_url"
            target="_blank"
            rel="noopener"
            class="font-sans font-semibold cursor-pointer border border-transparent rounded-sm inline-flex items-center justify-center gap-2 tracking-wide whitespace-nowrap no-underline transition-all duration-nova ease-nova active:scale-[0.98] text-[15px] px-[30px] py-[15px] bg-nova-navy text-white hover:bg-nova-navy-700"
          >
            {{ t.project.viewOnline }}
            <NIcon name="arrow-up-right" :size="18" />
          </a>
          <NButton variant="accent" icon="arrow-right" to="/contact">{{ t.project.similar }}</NButton>
        </div>
      </NContainer>
    </section>

    <CtaBand v-if="!notFound" />

    <MediaLightbox v-if="lightboxSrc" :src="lightboxSrc" @close="lightboxSrc = null" />
  </div>
</template>
