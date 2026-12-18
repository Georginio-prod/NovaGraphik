<script setup lang="ts">
// A labelled input of the access pages (e-mail, password, 6-digit code).
// Its attributes (type, autocomplete…) go to the <input>, not the label.
defineOptions({ inheritAttrs: false })
defineProps<{ label: string }>()
const value = defineModel<string>({ required: true })
</script>

<template>
  <label class="block text-[11px] font-semibold tracking-wider uppercase text-fg-2 mt-3.5">
    {{ label }}
    <input
      v-model="value"
      v-bind="$attrs"
      class="w-full box-border font-sans text-sm normal-case tracking-normal font-normal text-fg-1 bg-nova-paper border border-line-strong rounded-sm px-3.5 py-3 outline-none mt-2 transition-[border-color,box-shadow,background] duration-nova focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)] focus:bg-nova-surface"
    />
  </label>
</template>
