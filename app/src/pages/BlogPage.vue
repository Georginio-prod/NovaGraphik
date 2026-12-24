<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useArticles } from '@/composables/useEditable'
import { articleCategories, filterByCategory, sortNewestFirst } from '@/lib/blog'
import NContainer from '@/components/base/NContainer.vue'
import NPill from '@/components/base/NPill.vue'
import NSkeleton from '@/components/base/NSkeleton.vue'
import BlogHero from '@/components/sections/BlogHero.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import ArticleCard from '@/components/blog/ArticleCard.vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()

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
          <div class="grid grid-cols-1 tab:grid-cols-[55fr_45fr] items-center">
            <NSkeleton radius="rounded-none" class="aspect-[15/16]" />
            <div class="relative -mt-6 ml-5 tab:mt-0 tab:-ml-14 bg-nova-surface shadow-nova-md p-6 tab:p-14 flex flex-col gap-3">
              <NSkeleton width="140px" height="12px" />
              <NSkeleton width="90%" height="38px" />
              <NSkeleton width="65%" height="38px" />
              <NSkeleton width="100%" height="16px" />
              <NSkeleton width="55%" height="16px" />
              <NSkeleton width="150px" height="38px" radius="rounded-none" class="mt-4" />
            </div>
          </div>
        </template>

        <template v-else-if="articles.length">
          <div class="flex gap-2 flex-wrap mb-10 tab:mb-14" role="group" :aria-label="t.blog.filterLabel">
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

          <ArticleCard v-if="featured" :key="featured.id" :article="featured" :placeholder-idx="0" featured class="mb-14 tab:mb-20" />

          <div v-if="others.length" class="grid gap-x-8 gap-y-12 tab:gap-y-14 grid-cols-1 tab:grid-cols-2">
            <ArticleCard
              v-for="(article, i) in others"
              :key="article.id"
              v-reveal="(i % 2) * 70"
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
