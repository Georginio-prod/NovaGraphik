<script setup lang="ts">
import { ref } from 'vue'
import { useAuth } from '@/composables/useAuth'
import NButton from '@/components/base/NButton.vue'
import AccessField from './AccessField.vue'
import AccessError from './AccessError.vue'
import { useAccessAction } from './useAccessAction'

const emit = defineEmits<{ done: [] }>()

const { login } = useAuth()
const { busy, error, run } = useAccessAction('Connexion impossible. Réessayez.')

const email = ref('')
const password = ref('')

async function submit() {
  if (await run(() => login(email.value.trim(), password.value))) emit('done')
}
</script>

<template>
  <form @submit.prevent="submit">
    <AccessField v-model="email" label="E-mail" type="email" autocomplete="username" placeholder="vous@novagraphik.fr" required />
    <AccessField v-model="password" label="Mot de passe" type="password" autocomplete="current-password" placeholder="••••••••" required />
    <AccessError :message="error" />
    <NButton variant="accent" size="lg" icon="arrow-right" block class="mt-5">
      {{ busy ? 'Connexion…' : 'Se connecter' }}
    </NButton>
  </form>
</template>
