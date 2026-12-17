<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useContacts } from '@/composables/useContacts'
import { useSettings } from '@/composables/useSettings'
import { useI18n } from '@/i18n'
import NContainer from '@/components/base/NContainer.vue'
import PrivacyHero from '@/components/sections/PrivacyHero.vue'

const { load } = useSettings()
onMounted(load)
const { t } = useI18n()
const { email, phone, location } = useContacts()

const sections = computed(() =>
  t.value.privacy.sections({ email: email.value, phone: phone.value, location: location.value }),
)
</script>

<template>
  <div>
    <PrivacyHero
      :eyebrow="t.privacy.eyebrow"
      :title="t.privacy.title"
      :accent="t.privacy.accent"
      :intro="t.privacy.intro"
    />

    <section class="py-12 tab:py-20 bg-nova-paper">
      <NContainer>
        <div class="max-w-[760px] mx-auto">
          <p class="text-[13px] text-fg-3 m-0 mb-10">{{ t.privacy.lastUpdated }}</p>
          <article v-for="section in sections" :key="section.title" class="mb-10 last:mb-0">
            <h2 class="font-display font-semibold text-[26px] leading-tight text-fg-1 m-0 mb-4">{{ section.title }}</h2>
            <p
              v-for="paragraph in section.paragraphs"
              :key="paragraph"
              class="text-[15.5px] leading-relaxed text-fg-2 m-0 mb-3"
            >{{ paragraph }}</p>
            <ul v-if="section.items" class="list-disc marker:text-nova-teal m-0 mb-3 pl-5 flex flex-col gap-2 text-[15.5px] leading-relaxed text-fg-2">
              <li v-for="item in section.items" :key="item">{{ item }}</li>
            </ul>
            <p v-if="section.note" class="text-[15.5px] leading-relaxed text-fg-2 m-0">{{ section.note }}</p>
          </article>
        </div>
      </NContainer>
    </section>
  </div>
</template>
