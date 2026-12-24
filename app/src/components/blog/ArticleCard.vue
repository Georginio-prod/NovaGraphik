<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import type { Article } from '@/lib/api'
import { articleEyebrow, articleParagraphs } from '@/lib/blog'
import { bindPunctuation } from '@/lib/typography'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import ArticleSpread from './ArticleSpread.vue'
import { useI18n } from '@/i18n'

const props = defineProps<{
  article: Article
  placeholderIdx: number
  /** The article that leads the list: with a badge and the start of its text. */
  featured?: boolean
}>()

const { t, localePath } = useI18n()
const coverFailed = ref(false)
const opening = computed(() => (props.featured ? articleParagraphs(props.article)[0] : undefined))
</script>

<template>
  <RouterLink
    :to="localePath(`/blogs/${article.slug}`)"
    class="group block no-underline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-nova-teal"
  >
    <ArticleSpread
      :eyebrow="articleEyebrow(article)"
      :title="article.title"
      :title-tag="featured ? 'h2' : 'h3'"
      :badge="featured ? t.blog.featured : undefined"
    >
      <template #photo>
        <div class="absolute inset-0 overflow-hidden bg-nova-cloud">
          <img
            v-if="article.cover_image && !coverFailed"
            :src="article.cover_image"
            alt=""
            class="block h-full w-full object-cover transition-transform duration-nova-slow ease-nova group-hover:scale-[1.04]"
            @error="coverFailed = true"
          />
          <NPlaceholder v-else :idx="placeholderIdx" height="100%" radius="rounded-none" class="h-full w-full" />
        </div>
      </template>
      <p v-if="article.excerpt" :class="{ 'spread-lead': opening }">{{ bindPunctuation(article.excerpt) }}</p>
      <p v-if="opening">{{ bindPunctuation(opening) }}</p>
      <template #action>
        <span class="inline-block bg-nova-cloud dark:bg-line-strong px-5 py-3 font-sans text-[11px] font-bold uppercase leading-none tracking-[0.16em] text-fg-1 transition-colors duration-nova ease-nova group-hover:bg-nova-lime group-hover:text-[#042b16]">
          {{ t.blog.readMore }}
        </span>
      </template>
    </ArticleSpread>
  </RouterLink>
</template>
