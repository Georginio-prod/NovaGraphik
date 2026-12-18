<script setup lang="ts">
import { ref } from 'vue'
import { verifyTotpCode } from '@/lib/mfa'
import NButton from '@/components/base/NButton.vue'
import CodeField from './CodeField.vue'
import AccessError from './AccessError.vue'
import { useAccessAction } from './useAccessAction'

const emit = defineEmits<{ done: [] }>()

const code = ref('')
const { busy, error, run } = useAccessAction('Vérification impossible. Réessayez.')

async function verify() {
  if (await run(() => verifyTotpCode(code.value))) emit('done')
}
</script>

<template>
  <form @submit.prevent="verify">
    <CodeField v-model="code" />
    <AccessError :message="error" />
    <NButton variant="accent" size="lg" icon="arrow-right" block class="mt-5">
      {{ busy ? 'Vérification…' : 'Valider' }}
    </NButton>
  </form>
</template>
