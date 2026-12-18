<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { confirmTotpEnrollment, startTotpEnrollment, type TotpEnrollment } from '@/lib/mfa'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import CodeField from './CodeField.vue'
import AccessError from './AccessError.vue'
import { useAccessAction } from './useAccessAction'

// First sign-in: the admin links an authenticator app to the account. From
// then on, every sign-in asks for its code after the password.
const emit = defineEmits<{ done: [] }>()

const enrollment = ref<TotpEnrollment | null>(null)
const code = ref('')
const isSecretShown = ref(false)
const { busy, error, run } = useAccessAction('Activation impossible. Réessayez.')

onMounted(() => run(async () => (enrollment.value = await startTotpEnrollment())))

async function confirm() {
  const factorId = enrollment.value?.factorId
  if (factorId && (await run(() => confirmTotpEnrollment(factorId, code.value)))) emit('done')
}
</script>

<template>
  <ol class="m-0 mb-4 pl-5 text-[13.5px] text-fg-2 space-y-1.5">
    <li>Installez <strong>Google Authenticator</strong> (ou Microsoft Authenticator) sur votre téléphone.</li>
    <li>Dans l’application, ajoutez un compte et scannez ce QR code.</li>
    <li>Saisissez le code à 6 chiffres qu’elle affiche.</li>
  </ol>

  <div v-if="enrollment" class="flex flex-col items-center gap-2 mb-2">
    <img :src="enrollment.qrCode" alt="QR code à scanner avec l’application" class="w-[184px] h-[184px] bg-white p-2 rounded-md border border-line" />
    <code v-if="isSecretShown" class="select-all break-all text-center text-[12.5px] text-fg-1 bg-nova-paper border border-line rounded-sm px-3 py-2">
      {{ enrollment.secret }}
    </code>
    <button
      v-else
      type="button"
      class="inline-flex items-center gap-1.5 text-[12px] text-fg-3 hover:text-nova-teal"
      @click="isSecretShown = true"
    >
      <NIcon name="eye" :size="13" /> Impossible de scanner ? Afficher la clé à saisir
    </button>
  </div>
  <p v-else-if="busy" class="text-fg-3 text-[13px]">Préparation du QR code…</p>

  <form v-if="enrollment" @submit.prevent="confirm">
    <CodeField v-model="code" />
    <AccessError :message="error" />
    <NButton variant="accent" size="lg" icon="shield-check" block class="mt-5">
      {{ busy ? 'Vérification…' : 'Activer la double authentification' }}
    </NButton>
  </form>
  <AccessError v-else :message="error" />
</template>
