<script setup lang="ts">
// On/off switch; the default slot is its label.
const isOn = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="flex items-center gap-3 cursor-pointer w-fit max-w-full">
    <input v-model="isOn" type="checkbox" class="sr-only peer" />
    <span class="switch" aria-hidden="true" />
    <span class="text-[13.5px] font-semibold text-fg-1"><slot /></span>
  </label>
</template>

<style scoped>
.switch {
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 26px;
  border-radius: 9999px;
  background: var(--color-nova-mist);
  transition: background-color 200ms;
}
.switch::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 9999px;
  background: #fff;
  transition: translate 200ms var(--ease-nova-out);
}
.peer:checked + .switch {
  background: var(--color-nova-teal);
}
.peer:checked + .switch::after {
  translate: 18px 0;
}
.peer:focus-visible + .switch {
  box-shadow: 0 0 0 3px rgba(12, 242, 93, 0.35);
}

@media (prefers-reduced-motion: reduce) {
  .switch,
  .switch::after {
    transition: none;
  }
}
</style>
