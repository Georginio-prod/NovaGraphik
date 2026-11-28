<script setup lang="ts">
import NButton from '@/components/base/NButton.vue'
import WhatsAppButton from '@/components/base/WhatsAppButton.vue'
import { whatsappMessage } from '@/lib/whatsapp'

// Phone-only bar keeping the two ways to start a project within thumb reach.
</script>

<template>
  <div class="fixed inset-x-0 bottom-0 z-40 flex gap-2.5 px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] bg-nova-navy-900 border-t border-nova-line-dark">
    <WhatsAppButton tone="onDark" class="flex-1" :message="whatsappMessage.general()" source="mobile_dock">WhatsApp</WhatsAppButton>
    <NButton variant="accent" class="flex-1" to="/estimer">Estimer mon projet</NButton>
  </div>
</template>
