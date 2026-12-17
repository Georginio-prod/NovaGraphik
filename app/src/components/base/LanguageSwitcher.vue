<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { messagesFor, useI18n } from '@/i18n'
import { LOCALES, localePath } from '@/i18n/locales'
import { track } from '@/lib/analytics'

/** `onDark`: glass style for the navbar pill, which is dark in both themes. */
withDefaults(defineProps<{ onDark?: boolean }>(), { onDark: false })

const route = useRoute()
const { locale } = useI18n()

// The same page in the other language (same slug, query and anchor).
const target = computed(() => {
  const otherLocale = LOCALES.find((candidate) => candidate !== locale.value) ?? locale.value
  return {
    locale: otherLocale,
    path: localePath(route.fullPath, otherLocale),
    language: messagesFor(otherLocale).language,
  }
})

function trackSwitch() {
  track('language_switched', { from: locale.value, to: target.value.locale })
}
</script>

<template>
  <RouterLink
    :to="target.path"
    :hreflang="target.locale"
    :lang="target.locale"
    :aria-label="target.language.viewSiteIn"
    :title="target.language.name"
    class="w-[38px] h-[38px] border grid place-items-center font-glyphic text-[11px] font-semibold tracking-[0.12em] no-underline transition-[border-color,background-color,color] duration-nova"
    :class="
      onDark
        ? 'rounded-full border-white/20 bg-white/10 text-white hover:border-nova-lime hover:text-nova-lime'
        : 'rounded-sm border-line-strong bg-nova-surface text-nova-navy hover:border-nova-navy dark:text-nova-lime dark:hover:border-nova-lime'
    "
    @click="trackSwitch"
  >{{ target.language.short }}</RouterLink>
</template>
