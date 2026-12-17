<script setup lang="ts">
import { RouterLink } from 'vue-router'
import type { Article } from '@/lib/api'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import { useI18n } from '@/i18n'

defineProps<{ article: Article; placeholderIdx: number }>()

const { localePath } = useI18n()
</script>

<template>
  <RouterLink
    :to="localePath(`/blogs/${article.slug}`)"
    class="group flex flex-col no-underline bg-nova-surface border border-line rounded-lg overflow-hidden shadow-nova-xs transition-all duration-nova ease-nova hover:shadow-nova-md hover:-translate-y-[3px]"
  >
    <NPlaceholder :idx="placeholderIdx" ratio="16 / 10" radius="rounded-none" :src="article.cover_image || undefined" />
    <div class="flex flex-col gap-2 p-5 px-[22px] flex-1">
      <NEyebrow class="text-[10px]">{{ article.category }} · {{ article.date }}</NEyebrow>
      <h3 class="font-display text-[22px] font-semibold m-0 leading-tight text-fg-1 transition-colors duration-nova group-hover:text-nova-teal">
        {{ article.title }}
      </h3>
      <p v-if="article.excerpt" class="text-[13.5px] leading-snug text-fg-3 m-0 line-clamp-3">{{ article.excerpt }}</p>
    </div>
  </RouterLink>
</template>
