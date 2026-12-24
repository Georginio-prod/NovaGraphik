<script setup lang="ts">
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

// The "×" that takes a prestation out of the visitor's list.
defineProps<{ name: string }>()
const { t } = useI18n()
</script>

<template>
  <button
    type="button"
    class="grid place-items-center w-9 h-9 shrink-0 rounded-full border-0 bg-transparent text-fg-3 cursor-pointer transition-colors duration-nova hover:bg-nova-surface hover:text-err"
    :aria-label="t.calculator.remove(name)"
  ><NIcon name="x" :size="16" /></button>
</template>
