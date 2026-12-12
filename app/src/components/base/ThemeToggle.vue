<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'
import NIcon from '@/components/base/NIcon.vue'

/** `onDark`: glass style for the navbar pill, which is dark in both themes. */
withDefaults(defineProps<{ onDark?: boolean }>(), { onDark: false })

const { isDark, toggle } = useTheme()
</script>

<template>
  <button
    type="button"
    class="w-[38px] h-[38px] border cursor-pointer grid place-items-center transition-[border-color,background-color] duration-nova"
    :class="
      onDark
        ? 'rounded-full border-white/20 bg-white/10 text-white hover:border-nova-lime'
        : 'rounded-sm border-line-strong bg-nova-surface text-nova-navy hover:border-nova-navy dark:text-nova-lime dark:hover:border-nova-lime'
    "
    :aria-label="isDark ? 'Passer au thème clair' : 'Passer au thème sombre'"
    :title="isDark ? 'Thème clair' : 'Thème sombre'"
    @click="toggle"
  >
    <NIcon :name="isDark ? 'sun' : 'moon'" :size="17" />
  </button>
</template>
