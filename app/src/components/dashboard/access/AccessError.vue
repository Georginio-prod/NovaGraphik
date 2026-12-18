<script setup lang="ts">
import NIcon from '@/components/base/NIcon.vue'

defineProps<{ message: string }>()
</script>

<template>
  <p v-if="message" role="alert" class="flex items-center gap-1.5 text-err text-[13px] mt-4 mb-0">
    <NIcon name="lock" :size="14" /> {{ message }}
  </p>
</template>
