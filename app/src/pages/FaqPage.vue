<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useHead } from '@unhead/vue'
import { useFaq } from '@/composables/useEditable'
import NContainer from '@/components/base/NContainer.vue'
import NIcon from '@/components/base/NIcon.vue'
import FaqHero from '@/components/sections/FaqHero.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const { items, loaded, load } = useFaq()
onMounted(load)

// Lets search engines show the answers straight in their results.
const faqJsonLd = computed(() =>
  JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.value.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }),
)
useHead({ script: [{ type: 'application/ld+json', innerHTML: faqJsonLd }] })
</script>

<template>
  <div>
    <FaqHero
      :eyebrow="t.faq.eyebrow"
      :title="t.faq.title"
      :accent="t.faq.accent"
      :intro="t.faq.intro"
      :questions="items"
    />

    <section class="py-12 tab:py-20 bg-nova-paper">
      <NContainer>
        <div class="max-w-[760px] mx-auto flex flex-col gap-3">
          <details
            v-for="item in items"
            :key="item.id"
            class="group bg-nova-surface border border-line rounded-lg shadow-nova-xs open:border-nova-teal transition-colors duration-nova"
          >
            <summary
              class="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 tab:px-6 tab:py-5 font-display font-semibold text-[18px] tab:text-[20px] leading-snug text-fg-1 [&::-webkit-details-marker]:hidden"
            >
              {{ item.question }}
              <NIcon
                name="plus"
                :size="18"
                class="shrink-0 text-nova-teal transition-transform duration-nova group-open:rotate-45"
              />
            </summary>
            <p class="m-0 px-5 pb-5 tab:px-6 tab:pb-6 text-[15.5px] leading-relaxed text-fg-2 whitespace-pre-line">{{ item.answer }}</p>
          </details>
          <p v-if="!loaded && !items.length" class="text-fg-3 text-center text-[13px]">{{ t.faq.loading }}</p>
        </div>
      </NContainer>
    </section>

    <CtaBand />
  </div>
</template>
