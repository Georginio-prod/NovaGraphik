<script setup lang="ts">
import { computed } from 'vue'
import AccessField from './AccessField.vue'

// The 6-digit code of the authenticator app. Phones offer to fill it in.
const CODE_LENGTH = 6

const code = defineModel<string>({ required: true })
const digits = computed({
  get: () => code.value,
  set: (typed: string) => (code.value = typed.replace(/\D/g, '').slice(0, CODE_LENGTH)),
})
</script>

<template>
  <AccessField
    v-model="digits"
    label="Code à 6 chiffres"
    inputmode="numeric"
    autocomplete="one-time-code"
    :maxlength="CODE_LENGTH"
    :pattern="`\\d{${CODE_LENGTH}}`"
    placeholder="123456"
    class="tracking-[0.4em]! text-lg!"
    required
    autofocus
  />
</template>
