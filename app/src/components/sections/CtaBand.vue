<script setup lang="ts">
import NButton from '@/components/base/NButton.vue'
import WhatsAppButton from '@/components/base/WhatsAppButton.vue'
import { whatsappMessage } from '@/lib/whatsapp'
</script>

<template>
  <section class="bg-nova-navy-900">
    <div class="mx-auto max-w-[1200px] px-5 tab:px-8 py-[72px] tab:py-[88px] flex flex-col desk:flex-row desk:items-end desk:justify-between gap-8">
      <div>
        <h2 class="font-sans font-extrabold font-wide text-[clamp(28px,4vw,46px)] leading-[1.05] tracking-tight text-white m-0">
          Donnons vie à votre marque.
        </h2>
        <p class="text-[17px] text-fg-on-dark-2 max-w-[520px] mt-4 mb-0">
          Une fourchette de prix en une minute, ou une conversation directe : nous répondons sous 24 h.
        </p>
      </div>
      <div class="flex gap-3.5 flex-wrap">
        <NButton variant="accent" size="lg" to="/estimer">Estimer mon projet</NButton>
        <WhatsAppButton tone="onDark" size="lg" :message="whatsappMessage.general()" source="cta_band" />
      </div>
    </div>
  </section>
</template>
