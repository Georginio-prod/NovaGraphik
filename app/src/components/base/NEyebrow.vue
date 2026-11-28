<script setup lang="ts">
withDefaults(defineProps<{ onDark?: boolean }>(), { onDark: false })
</script>

<template>
  <div
    class="font-sans text-[15px] font-semibold"
    :class="onDark ? 'text-nova-teal-soft' : 'text-nova-teal dark:text-nova-teal-soft'"
  >
    <slot />
  </div>
</template>
