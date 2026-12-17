<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api, type Article } from '@/lib/api'
import { novaGrad } from '@/lib/gradients'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useSeo } from '@/composables/useSeo'
import { useI18n, useLocalizedRow } from '@/i18n'

const route = useRoute()
const { t, localePath } = useI18n()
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

const paragraphs = computed(() =>
  (article.value?.body || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean),
)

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
    <section v-if="article" class="bg-nova-paper">
      <!-- header -->
      <div class="bg-gradient-to-b from-nova-navy-900 to-nova-navy text-white">
        <NContainer>
          <div class="py-14 tab:py-[88px] max-w-[760px]">
            <RouterLink :to="localePath('/blogs')" class="inline-flex items-center gap-1.5 text-fg-on-dark-2 text-[13px] no-underline hover:text-white mb-6">
              <NIcon name="arrow-left" :size="15" /> {{ t.article.back }}
            </RouterLink>
            <NEyebrow on-dark>{{ article.category }} · {{ article.date }}</NEyebrow>
            <h1 class="font-display text-[clamp(30px,5vw,52px)] font-semibold leading-tight tracking-tight mt-3 mb-0">
              {{ article.title }}
            </h1>
            <p v-if="article.excerpt" class="text-[17px] text-fg-on-dark-2 leading-relaxed mt-5 mb-0">
              {{ article.excerpt }}
            </p>
          </div>
        </NContainer>
      </div>

      <NContainer>
        <!-- Fiche à gauche, texte à droite (empilés sur mobile). Les visuels sont
             des affiches en portrait : on les montre entiers, jamais recadrés. -->
        <div class="py-12 tab:py-16 grid items-start gap-8 tab:gap-10 desk:gap-14 tab:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] desk:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
          <figure class="m-0 w-full max-w-[480px] mx-auto tab:max-w-none tab:sticky tab:top-[calc(var(--nav-h)+24px)]">
            <img
              v-if="article.cover_image && !coverFailed"
              :src="article.cover_image"
              :alt="article.title"
              class="block w-full h-auto rounded-xl shadow-nova-md"
              @error="coverFailed = true"
            />
            <div
              v-else
              class="aspect-[4/5] w-full rounded-xl"
              :style="{ background: novaGrad(article.id) }"
            />
          </figure>

          <div class="min-w-0">
            <article class="flex flex-col gap-5">
              <p v-for="(p, i) in paragraphs" :key="i" class="text-[16.5px] leading-relaxed text-fg-2 m-0">{{ p }}</p>
              <p v-if="!paragraphs.length" class="text-fg-3 m-0">{{ t.article.comingSoon }}</p>
            </article>
            <div class="mt-10 pt-8 border-t border-line flex flex-wrap gap-3 items-center justify-between">
              <RouterLink :to="localePath('/blogs')" class="inline-flex items-center gap-1.5 text-nova-teal text-[14px] font-semibold no-underline hover:text-nova-navy">
                <NIcon name="arrow-left" :size="16" /> {{ t.article.back }}
              </RouterLink>
              <NButton variant="accent" icon="arrow-right" to="/contact">{{ t.common.requestQuote }}</NButton>
            </div>
          </div>
        </div>
      </NContainer>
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

    <CtaBand />
  </div>
</template>
