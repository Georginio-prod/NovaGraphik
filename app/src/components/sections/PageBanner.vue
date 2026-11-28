<script setup lang="ts">
import { useViewport } from '@/composables/useViewport'
import NEyebrow from '@/components/base/NEyebrow.vue'

defineProps<{
  eyebrow: string
  title: string
  intro?: string
}>()

const { isMobile } = useViewport()
</script>

<template>
  <section class="bg-nova-navy-900">
    <div
      class="mx-auto max-w-[1200px]"
      :class="isMobile ? 'px-5 py-14 pb-12' : 'px-8 pt-[88px] pb-[72px]'"
    >
      <NEyebrow on-dark v-enter="0" class="mb-[18px]">{{ eyebrow }}</NEyebrow>
      <h1
        v-enter="1"
        class="font-sans font-extrabold font-wide text-[clamp(32px,4.8vw,58px)] leading-[1.04] tracking-tight text-white m-0 max-w-[820px]"
      >{{ title }}</h1>
      <p
        v-if="intro"
        v-enter="2"
        class="text-[17px] leading-relaxed text-fg-on-dark-2 max-w-[580px] mt-[22px] mb-0"
      >{{ intro }}</p>
    </div>
  </section>
</template>
