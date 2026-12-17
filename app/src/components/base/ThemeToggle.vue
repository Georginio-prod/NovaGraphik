<script setup lang="ts">
import { useTheme } from '@/composables/useTheme'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

/** `onDark`: glass style for the navbar pill, which is dark in both themes. */
withDefaults(defineProps<{ onDark?: boolean }>(), { onDark: false })

const { isDark, toggle } = useTheme()
const { t } = useI18n()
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
    :aria-label="isDark ? t.theme.switchToLight : t.theme.switchToDark"
    :title="isDark ? t.theme.light : t.theme.dark"
    @click="toggle"
  >
    <NIcon :name="isDark ? 'sun' : 'moon'" :size="17" />
  </button>
</template>
