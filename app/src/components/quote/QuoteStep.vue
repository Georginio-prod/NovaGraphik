<script setup lang="ts">
// One numbered step of the quote request form.
defineProps<{ number: number; title: string; hint?: string }>()
</script>

<template>
  <fieldset class="m-0 p-0 border-0 min-w-0 flex flex-col gap-3">
    <legend class="p-0 mb-3 text-[13px] font-semibold text-fg-1">
      {{ number }}. {{ title }}
      <span v-if="hint" class="font-normal text-fg-3">{{ hint }}</span>
    </legend>
    <slot />
  </fieldset>
</template>
