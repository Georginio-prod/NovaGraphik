<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, type Article } from '@/lib/api'
import { novaGrad } from '@/lib/gradients'
import { articleEyebrow, articleParagraphs, codeArticle, coverRatio, pullQuote } from '@/lib/blog'
import { bindPunctuation } from '@/lib/typography'
import MediaLightbox from '@/components/base/MediaLightbox.vue'
import NContainer from '@/components/base/NContainer.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import ArticleSpread from '@/components/blog/ArticleSpread.vue'
import { useJsonLd } from '@/composables/useJsonLd'
import { useSeo } from '@/composables/useSeo'
import { frenchDateToIso } from '@/lib/frenchDate'
import { blogPostingJsonLd, breadcrumbJsonLd } from '@/lib/seo'
import { useI18n, useLocalizedRow } from '@/i18n'

const route = useRoute()
const { t, locale, localePath } = useI18n()
const row = ref<Article | null>(null)
const article = useLocalizedRow(row)
const loading = ref(true)
const notFound = ref(false)
// Image de couverture introuvable : on affiche le dégradé de repli à la place.
const coverFailed = ref(false)

useSeo({
  type: 'article',
  title: () => article.value?.title,
  description: () => article.value?.excerpt || undefined,
  image: () => article.value?.cover_image || undefined,
  noindex: () => notFound.value,
})
useJsonLd(() =>
  article.value && row.value
    ? blogPostingJsonLd({
        title: article.value.title,
        description: article.value.excerpt,
        path: route.path,
        language: locale.value,
        image: article.value.cover_image,
        // The date is typed in French, whatever the page's language.
        datePublished: frenchDateToIso(row.value.date),
      })
    : undefined,
)
useJsonLd(() =>
  article.value
    ? breadcrumbJsonLd([
        { name: t.value.nav.home, path: localePath('/') },
        { name: t.value.nav.blog, path: localePath('/blogs') },
        { name: article.value.title, path: route.path },
      ])
    : undefined,
)

const paragraphs = computed(() => (article.value ? articleParagraphs(article.value) : []))
// The article's take-away, quoted in large type under it.
const quote = computed(() => pullQuote(paragraphs.value))
// An article that ends on that very sentence does not say it twice in a row.
const cardParagraphs = computed(() =>
  paragraphs.value.length > 1 && paragraphs.value.at(-1) === quote.value ? paragraphs.value.slice(0, -1) : paragraphs.value,
)
// The photo opens full screen on click.
const isPhotoOpen = ref(false)

async function load(slug: string) {
  loading.value = true
  notFound.value = false
  coverFailed.value = false
  row.value = null
  try {
    const d = await api.get<{ item: Article }>(`/articles/${slug}`)
    row.value = d.item
  } catch {
    row.value = codeArticle(slug)
    notFound.value = !row.value
  } finally {
    loading.value = false
  }
}

onMounted(() => load(String(route.params.slug)))
watch(() => route.params.slug, (s) => s && load(String(s)))
</script>

<template>
  <div>
    <!-- The photo, whole, and the article on a white card that laps over it. -->
    <section v-if="article" class="bg-nova-paper text-fg-1">
      <div class="mx-auto max-w-[1200px] px-5 tab:px-8 pt-8 tab:pt-10 pb-14 tab:pb-20">
        <RouterLink :to="localePath('/blogs')" class="inline-flex items-center gap-1.5 text-nova-teal dark:text-nova-teal-300 text-[13px] font-semibold no-underline hover:text-fg-1">
          <NIcon name="arrow-left" :size="15" /> {{ t.article.back }}
        </RouterLink>

        <ArticleSpread
          class="mt-8 tab:mt-9"
          :eyebrow="articleEyebrow(article)"
          :title="article.title"
          title-tag="h1"
          :badge="t.article.badge"
          :photo-ratio="coverRatio(article.cover_image)"
          reading
        >
          <template #photo>
            <button
              v-if="article.cover_image && !coverFailed"
              type="button"
              class="group absolute inset-0 w-full h-full p-0 border-0 bg-transparent cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-nova-teal"
              :aria-label="`${t.common.enlarge} : ${article.title}`"
              @click="isPhotoOpen = true"
            >
              <img :src="article.cover_image" :alt="article.title" class="block w-full h-full object-cover" @error="coverFailed = true" />
              <span
                aria-hidden="true"
                class="absolute left-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[rgba(2,44,61,0.85)] px-3 py-1.5 font-glyphic text-[10px] uppercase tracking-[0.18em] text-white opacity-0 transition-opacity duration-nova group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {{ t.common.enlarge }} <NIcon name="maximize" :size="13" color="#0cf25d" />
              </span>
            </button>
            <div v-else class="absolute inset-0" :style="{ background: novaGrad(article.id) }" />
          </template>

          <p v-if="article.excerpt" class="spread-lead">{{ bindPunctuation(article.excerpt) }}</p>
          <p v-for="(paragraph, index) in cardParagraphs" :key="index">{{ bindPunctuation(paragraph) }}</p>
          <p v-if="!paragraphs.length" class="text-fg-3">{{ t.article.comingSoon }}</p>

          <template #action>
            <NButton variant="accent" icon="arrow-right" to="/contact">{{ t.common.requestQuote }}</NButton>
          </template>
        </ArticleSpread>

        <blockquote v-if="quote" class="m-0 mt-14 tab:mt-20 mx-auto max-w-[820px] text-center">
          <p class="m-0 font-display italic font-medium text-[clamp(24px,3vw,38px)] leading-[1.2] text-balance">{{ bindPunctuation(`« ${quote} »`) }}</p>
        </blockquote>
      </div>
    </section>

    <section v-else-if="loading" class="bg-nova-paper">
      <NContainer><p class="py-24 text-center text-fg-3">{{ t.common.loading }}</p></NContainer>
    </section>

    <section v-else class="bg-nova-paper">
      <NContainer>
        <div class="py-24 text-center">
          <h1 class="font-display text-3xl font-semibold text-fg-1 mb-3">{{ t.article.notFound }}</h1>
          <p class="text-fg-3 mb-6">{{ t.article.notFoundText }}</p>
          <NButton variant="ghost" icon="arrow-left" to="/blogs">{{ t.article.backToArticles }}</NButton>
        </div>
      </NContainer>
    </section>

    <CtaBand plain />
    <MediaLightbox v-if="isPhotoOpen && article?.cover_image" :src="article.cover_image" @close="isPhotoOpen = false" />
  </div>
</template>
