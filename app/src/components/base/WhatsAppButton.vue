<script setup lang="ts">
import { computed } from 'vue'
import { useWhatsApp } from '@/composables/useWhatsApp'
import { track } from '@/lib/analytics'
import NIcon from './NIcon.vue'

// Opens a WhatsApp chat with Nova, the message already written. `source` names
// the place the click came from in the analytics.
const props = withDefaults(defineProps<{
  message: string
  source: string
  tone?: 'onLight' | 'onDark'
  size?: 'md' | 'lg'
  block?: boolean
}>(), {
  tone: 'onLight',
  size: 'md',
  block: false,
})

const { hrefFor } = useWhatsApp()
const href = computed(() => hrefFor(props.message))

const TONES = {
  onLight: 'bg-nova-card text-fg-1 border-line-strong hover:border-nova-navy dark:hover:border-nova-teal-soft',
  onDark: 'bg-transparent text-white border-nova-line-dark hover:border-white/60',
}
const SIZES = {
  md: 'text-[14px] h-11 px-5',
  lg: 'text-[15px] h-[52px] px-6',
}
</script>

<template>
  <a
    :href="href"
    target="_blank"
    rel="noopener"
    class="font-sans font-semibold border rounded-sm inline-flex items-center justify-center gap-2.5 whitespace-nowrap no-underline transition-colors duration-nova"
    :class="[TONES[tone], SIZES[size], block && 'w-full']"
    @click="track('whatsapp_clicked', { source })"
  >
    <NIcon name="message-circle" :size="18" color="#25d366" />
    <slot>Écrire sur WhatsApp</slot>
  </a>
</template>
