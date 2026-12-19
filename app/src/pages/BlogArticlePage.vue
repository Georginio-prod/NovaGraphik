<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, type Article } from '@/lib/api'
import { novaGrad } from '@/lib/gradients'
import { newspaperLayout, pullQuote } from '@/lib/blog'
import MediaLightbox from '@/components/base/MediaLightbox.vue'
import NContainer from '@/components/base/NContainer.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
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

const paragraphs = computed(() =>
  (article.value?.body || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
)
// Laid out like a newspaper page: a column each side of the photo, the rest below.
const columns = computed(() => newspaperLayout(paragraphs.value))
// The article's take-away, quoted in the banner at the foot of the page.
const quote = computed(() => pullQuote(paragraphs.value))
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
    <!-- A newspaper page: masthead, big headline, the photo (whole, in its own
         colours) between two columns of text, the rest across the page. -->
    <section v-if="article" class="bg-nova-paper text-fg-1">
      <div class="max-w-[1140px] mx-auto px-5 tab:px-8 pt-[calc(var(--nav-h)+32px)] pb-14 tab:pb-20">
        <RouterLink :to="localePath('/blogs')" class="inline-flex items-center gap-1.5 text-nova-teal text-[13px] font-semibold no-underline hover:text-fg-1">
          <NIcon name="arrow-left" :size="15" /> {{ t.article.back }}
        </RouterLink>

        <header class="mt-5">
          <div class="paper-rule" />
          <div class="py-4 tab:py-5 grid grid-cols-2 tab:grid-cols-[1fr_auto_1fr] items-center gap-x-3 gap-y-4 tab:gap-6">
            <span class="paper-box justify-self-start">{{ article.category }}</span>
            <p class="m-0 col-span-2 tab:col-span-1 -order-1 tab:order-none font-glyphic font-semibold text-[clamp(22px,3.2vw,38px)] tracking-[0.08em] text-center whitespace-nowrap">
              {{ t.article.masthead }}
            </p>
            <span class="paper-box justify-self-end">{{ article.date }}</span>
          </div>
          <div class="paper-rule" />

          <h1 class="m-0 mt-7 tab:mt-9 font-display font-bold uppercase text-center text-[clamp(38px,6.6vw,92px)] leading-[0.92] tracking-[-0.01em] text-balance">
            {{ article.title }}
          </h1>
          <p v-if="article.excerpt" class="m-0 mt-4 tab:mt-5 mx-auto max-w-[900px] font-display italic text-center text-[clamp(20px,2.4vw,30px)] leading-snug text-fg-2 text-balance">
            {{ article.excerpt }}
          </p>
          <div class="paper-rule mt-7 tab:mt-9" />
        </header>

        <div class="mt-8 tab:mt-10 grid gap-x-8 gap-y-7 tab:grid-cols-2 desk:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-start">
          <figure class="m-0 tab:col-span-2 desk:col-span-1 desk:order-2 w-full max-w-[460px] mx-auto">
            <button
              v-if="article.cover_image && !coverFailed"
              type="button"
              class="group relative block w-full p-0 border-0 bg-transparent cursor-zoom-in"
              :aria-label="`${t.common.enlarge} : ${article.title}`"
              @click="isPhotoOpen = true"
            >
              <img :src="article.cover_image" :alt="article.title" class="block w-full h-auto" @error="coverFailed = true" />
              <span
                aria-hidden="true"
                class="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-[rgba(2,44,61,0.85)] px-3 py-1.5 font-glyphic text-[10px] uppercase tracking-[0.18em] text-white opacity-0 transition-opacity duration-nova group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {{ t.common.enlarge }} <NIcon name="maximize" :size="13" color="#0cf25d" />
              </span>
            </button>
            <div v-else class="aspect-[4/5] w-full" :style="{ background: novaGrad(article.id) }" />
          </figure>

          <div class="paper-column paper-column--lead desk:order-1">
            <p v-for="(paragraph, index) in columns.left" :key="index">{{ paragraph }}</p>
            <p v-if="!paragraphs.length" class="text-fg-3">{{ t.article.comingSoon }}</p>
          </div>
          <div v-if="columns.right.length" class="paper-column desk:order-3">
            <p v-for="(paragraph, index) in columns.right" :key="index">{{ paragraph }}</p>
          </div>
        </div>

        <div v-if="columns.below.length" class="paper-column paper-column--below mt-8 pt-7 border-t border-current">
          <p v-for="(paragraph, index) in columns.below" :key="index">{{ paragraph }}</p>
        </div>

        <!-- Closing banner, like the foot of a front page: the article's take-away. -->
        <div class="mt-10 tab:mt-12">
          <div class="paper-rule" />
          <blockquote v-if="quote" class="paper-banner my-2 bg-nova-navy-900 text-white">
            <span aria-hidden="true" class="text-nova-lime">✱</span>
            <p class="m-0">« {{ quote }} »</p>
            <span aria-hidden="true" class="text-nova-lime">✱</span>
          </blockquote>
          <div class="paper-rule paper-rule--flip" :class="{ 'mt-1': !quote }" />
        </div>

        <div class="mt-8 flex flex-wrap gap-3 items-center justify-between">
          <RouterLink :to="localePath('/blogs')" class="inline-flex items-center gap-1.5 text-nova-teal text-[14px] font-semibold no-underline hover:text-fg-1">
            <NIcon name="arrow-left" :size="16" /> {{ t.article.back }}
          </RouterLink>
          <NButton variant="accent" icon="arrow-right" to="/contact">{{ t.common.requestQuote }}</NButton>
        </div>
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

<style scoped>
/* A thick rule over a thin one, as under a newspaper masthead. */
.paper-rule {
  height: 7px;
  background:
    linear-gradient(currentColor, currentColor) top / 100% 3px no-repeat,
    linear-gradient(currentColor, currentColor) 0 6px / 100% 1px no-repeat;
}
.paper-rule--flip {
  background:
    linear-gradient(currentColor, currentColor) 0 0 / 100% 1px no-repeat,
    linear-gradient(currentColor, currentColor) bottom / 100% 3px no-repeat;
}

/* The boxed labels either side of the masthead. */
.paper-box {
  padding: 6px 10px;
  border: 1.5px solid currentColor;
  outline: 1px solid currentColor;
  outline-offset: 3px;
  font-family: var(--font-glyphic);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.14em;
  line-height: 1.3;
  text-align: center;
  text-transform: uppercase;
  max-width: 100%;
}

/* Justified serif text; each column opens on a bold line, the first on a drop cap. */
.paper-column {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 500;
  line-height: 1.55;
  hyphens: auto;
  color: var(--color-fg-1);
}
.paper-column p {
  margin: 0 0 0.85em;
}
.paper-column p:last-child {
  margin-bottom: 0;
}
@media (min-width: 760px) {
  .paper-column {
    text-align: justify;
  }
  .paper-column > p:first-child::first-line {
    font-weight: 700;
    letter-spacing: 0.02em;
  }
}
.paper-column--lead > p:first-child::first-letter {
  float: left;
  margin: 0.08em 0.1em 0 0;
  font-size: 3.6em;
  font-weight: 700;
  line-height: 0.8;
  color: var(--color-nova-teal);
}
@media (min-width: 760px) {
  .paper-column--below {
    columns: 2;
    column-gap: 2.5rem;
    column-rule: 1px solid var(--color-line-strong);
  }
}

.paper-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: clamp(12px, 2.4vw, 28px);
  margin-inline: 0;
  padding: clamp(16px, 2.4vw, 26px) clamp(16px, 3vw, 40px);
  font-family: var(--font-display);
  font-size: clamp(20px, 2.6vw, 32px);
  font-style: italic;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  text-wrap: balance;
}
/* Keeps the stars close to the quote. */
.paper-banner p {
  max-width: 40ch;
}
</style>
