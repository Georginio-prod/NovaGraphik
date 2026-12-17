<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useViewport } from '@/composables/useViewport'
import { useArticles } from '@/composables/useEditable'
import { articleCategories, filterByCategory, sortNewestFirst } from '@/lib/blog'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'
import NPill from '@/components/base/NPill.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import NSkeleton from '@/components/base/NSkeleton.vue'
import BlogHero from '@/components/sections/BlogHero.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import ArticleCard from '@/components/blog/ArticleCard.vue'
import { useI18n } from '@/i18n'

const { isMobile } = useViewport()
const { t, localePath } = useI18n()

const { items, frenchItems, loaded, load } = useArticles()
onMounted(load)
const showSkeleton = computed(() => !loaded.value && !items.value.length)

const articles = computed(() => sortNewestFirst(items.value, frenchItems.value))
const categories = computed(() => articleCategories(articles.value))
// null shows every category.
const activeCategory = ref<string | null>(null)
const shownArticles = computed(() => filterByCategory(articles.value, activeCategory.value))

// The newest illustrated article of the selection leads; the others follow, newest first, in one even grid.
const featured = computed(() => shownArticles.value.find(({ cover_image }) => cover_image) ?? shownArticles.value[0])
const others = computed(() => shownArticles.value.filter((article) => article !== featured.value))

const LIST_ID = 'articles'
</script>

<template>
  <div>
    <BlogHero
      :eyebrow="t.blog.eyebrow"
      :title="t.blog.title"
      :accent="t.blog.accent"
      :intro="t.blog.intro"
      :articles="articles"
      :list-anchor="`#${LIST_ID}`"
    />
    <section :id="LIST_ID" class="py-10 tab:py-14 pb-16 tab:pb-24 bg-nova-paper scroll-mt-[var(--nav-h)]">
      <NContainer>
        <template v-if="showSkeleton">
          <div class="grid grid-cols-1 tab:grid-cols-[1.2fr_1fr] gap-0 tab:gap-8 bg-nova-surface border border-line rounded-xl overflow-hidden shadow-nova-sm mb-10">
            <NSkeleton :height="isMobile ? '200px' : '320px'" radius="rounded-none" />
            <div class="p-6 tab:py-10 tab:pr-10 flex flex-col gap-3 self-center">
              <NSkeleton width="140px" height="14px" />
              <NSkeleton width="85%" height="32px" />
              <NSkeleton width="100%" height="16px" />
              <NSkeleton width="55%" height="16px" />
            </div>
          </div>
          <div class="grid gap-[22px] grid-cols-1 tab:grid-cols-2 desk:grid-cols-3">
            <div v-for="i in 3" :key="i" class="bg-nova-surface border border-line rounded-lg overflow-hidden">
              <NSkeleton height="190px" radius="rounded-none" />
              <div class="p-5 flex flex-col gap-2.5">
                <NSkeleton width="90px" height="11px" />
                <NSkeleton width="80%" height="22px" />
                <NSkeleton width="100%" height="14px" />
              </div>
            </div>
          </div>
        </template>

        <template v-else-if="articles.length">
          <div class="flex gap-2 flex-wrap mb-8" role="group" :aria-label="t.blog.filterLabel">
            <NPill
              type="button"
              :active="activeCategory === null"
              :aria-pressed="activeCategory === null"
              @click="activeCategory = null"
            >{{ t.blog.allCategories }}</NPill>
            <NPill
              v-for="category in categories"
              :key="category"
              type="button"
              :active="category === activeCategory"
              :aria-pressed="category === activeCategory"
              @click="activeCategory = category"
            >{{ category }}</NPill>
          </div>

          <RouterLink
            v-if="featured"
            :key="featured.id"
            :to="localePath(`/blogs/${featured.slug}`)"
            class="group grid bg-nova-surface border border-line rounded-xl overflow-hidden shadow-nova-sm mb-10 grid-cols-1 gap-0 tab:grid-cols-[1.2fr_1fr] tab:gap-8 no-underline transition-shadow duration-nova hover:shadow-nova-md"
          >
            <NPlaceholder :idx="0" ratio="16 / 10" radius="rounded-none" :src="featured.cover_image || undefined" :label="t.blog.featured" />
            <div class="self-center" :class="isMobile ? 'p-6' : 'py-10 pr-10 pl-2'">
              <NEyebrow>{{ featured.category }} · {{ featured.date }}</NEyebrow>
              <h2 class="font-display text-[30px] tab:text-[34px] font-semibold leading-tight tracking-tight my-3.5 text-fg-1 transition-colors duration-nova group-hover:text-nova-teal">
                {{ featured.title }}
              </h2>
              <p class="text-[15px] leading-relaxed text-fg-2 m-0 mb-[22px]">{{ featured.excerpt }}</p>
              <span class="inline-flex items-center gap-2 text-nova-teal font-semibold text-[14px]">{{ t.blog.readMore }} <NIcon name="arrow-right" :size="16" /></span>
            </div>
          </RouterLink>

          <div v-if="others.length" class="grid gap-[22px] grid-cols-1 tab:grid-cols-2 desk:grid-cols-3">
            <ArticleCard
              v-for="(article, i) in others"
              :key="article.id"
              v-reveal="(i % 3) * 70"
              :article="article"
              :placeholder-idx="i + 1"
            />
          </div>
        </template>

        <p v-else class="text-fg-3 text-center text-[14px] py-10 m-0">{{ t.blog.empty }}</p>
      </NContainer>
    </section>
    <CtaBand />
  </div>
</template>
