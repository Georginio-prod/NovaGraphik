<script setup lang="ts">
import NContainer from '@/components/base/NContainer.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import ServiceCard from '@/components/sections/ServiceCard.vue'
import { useI18n } from '@/i18n'

// Where the agency's clients are and how a project runs at a distance.
const { t } = useI18n()
</script>

<template>
  <section class="py-16 tab:py-24 bg-nova-fog">
    <NContainer>
      <NSectionHeader :eyebrow="t.serviceArea.eyebrow" :title="t.serviceArea.title" :intro="t.serviceArea.intro" />
      <div class="grid gap-[18px] mt-8 tab:mt-12 tab:grid-cols-3">
        <ServiceCard
          v-for="(step, index) in t.serviceArea.steps"
          :key="step.title"
          v-reveal:scale="index * 60"
          :icon="step.icon"
          :title="step.title"
          :desc="step.description"
        />
      </div>
    </NContainer>
  </section>
</template>
