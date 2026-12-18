<script setup lang="ts">
import { RouterLink } from 'vue-router'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'
import LogoNova from '@/components/base/LogoNova.vue'

// The frame of the pages that lead into the dashboard: sign-in, double
// authentication, choosing a password.
defineProps<{ title: string; intro: string }>()
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-nova-navy-900 from-0% via-nova-navy via-[55%] to-nova-teal-deep grid place-items-center p-6 relative overflow-hidden">
    <img
      src="/assets/compass-mark-white.png"
      alt=""
      class="absolute -right-[120px] -bottom-[120px] w-[520px] opacity-[0.07] pointer-events-none"
    />
    <div v-enter="0" class="relative w-full max-w-[420px] bg-nova-surface rounded-xl p-10 shadow-nova-lg">
      <LogoNova variant="auto" entrance class="w-[150px] mb-6 text-fg-1" />
      <NEyebrow on-dark class="mb-2.5">Espace administrateur</NEyebrow>
      <h1 class="font-display text-[34px] font-semibold my-1.5 text-fg-1 tracking-tight">{{ title }}</h1>
      <p class="text-sm text-fg-3 m-0 mb-[26px]">{{ intro }}</p>

      <slot />

      <RouterLink
        to="/"
        class="inline-flex items-center gap-1.5 mt-[22px] text-[13px] text-fg-3 no-underline hover:text-nova-teal"
      >
        <NIcon name="arrow-left" :size="15" /> Retour au site
      </RouterLink>
    </div>
  </div>
</template>
