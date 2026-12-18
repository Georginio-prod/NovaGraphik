<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { EmailOtpType } from '@supabase/supabase-js'
import { useAuth } from '@/composables/useAuth'
import { DASHBOARD_LOGIN_PATH } from '@/lib/dashboardPaths'
import { readAssuranceLevels } from '@/lib/mfa'
import { captureError } from '@/lib/analytics'
import NButton from '@/components/base/NButton.vue'
import AccessShell from '@/components/dashboard/access/AccessShell.vue'
import AccessField from '@/components/dashboard/access/AccessField.vue'
import AccessError from '@/components/dashboard/access/AccessError.vue'
import { useAccessAction } from '@/components/dashboard/access/useAccessAction'

// The link of an invitation e-mail (manage-admins) lands here: its one-time
// token opens a session, the new admin chooses a password, and the login page
// takes them on to double authentication.
const LINK_TYPES: EmailOtpType[] = ['invite', 'recovery']
const MIN_PASSWORD_LENGTH = 10
const EXPIRED_LINK = 'Ce lien a expiré ou a déjà servi. Demandez une nouvelle invitation.'

const route = useRoute()
const router = useRouter()
const { signInWithEmailLink, changePassword, ensureSession } = useAuth()
const { busy, error, run } = useAccessAction('Enregistrement impossible. Réessayez.')

const isLinkOpen = ref(false)
const password = ref('')
const confirmation = ref('')

onMounted(openLink)

interface EmailLink {
  tokenHash: string
  type: EmailOtpType
}

async function openLink() {
  const link = linkFromAddress()
  // The token only works once: it leaves the address bar and the history.
  if (link) await router.replace({ query: {} })
  isLinkOpen.value = await run(() => (link ? openSession(link) : resumeNewAccount()))
}

function linkFromAddress(): EmailLink | null {
  const { token_hash: tokenHash, type } = route.query
  const isLink = typeof tokenHash === 'string' && LINK_TYPES.includes(type as EmailOtpType)
  return isLink ? { tokenHash, type: type as EmailOtpType } : null
}

async function openSession({ tokenHash, type }: EmailLink): Promise<void> {
  try {
    await signInWithEmailLink(tokenHash, type)
  } catch (cause) {
    captureError(cause, { feature: 'admin_invitation' })
    throw new Error(EXPIRED_LINK)
  }
}

/** The page reloaded after the link was used: only an account without double authentication yet goes on. */
async function resumeNewAccount(): Promise<void> {
  if (!(await ensureSession())) throw new Error(EXPIRED_LINK)
  const { isEnrolled, isVerified } = await readAssuranceLevels()
  if (isEnrolled && !isVerified) throw new Error(EXPIRED_LINK)
}

async function savePassword() {
  const isSaved = await run(async () => {
    if (password.value.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`Choisissez au moins ${MIN_PASSWORD_LENGTH} caractères.`)
    }
    if (password.value !== confirmation.value) throw new Error('Les deux mots de passe ne sont pas identiques.')
    await changePassword(password.value)
  })
  if (isSaved) await router.push(DASHBOARD_LOGIN_PATH)
}
</script>

<template>
  <AccessShell title="Bienvenue" intro="Choisissez le mot de passe de votre compte administrateur.">
    <form v-if="isLinkOpen" @submit.prevent="savePassword">
      <AccessField v-model="password" label="Mot de passe" type="password" autocomplete="new-password" :minlength="MIN_PASSWORD_LENGTH" required />
      <AccessField v-model="confirmation" label="Confirmez le mot de passe" type="password" autocomplete="new-password" required />
      <p class="text-[12px] text-fg-3 mt-2 mb-0">Au moins {{ MIN_PASSWORD_LENGTH }} caractères. Une phrase courte est plus sûre qu’un mot compliqué.</p>
      <AccessError :message="error" />
      <NButton variant="accent" size="lg" icon="arrow-right" block class="mt-5">
        {{ busy ? 'Enregistrement…' : 'Enregistrer et continuer' }}
      </NButton>
    </form>
    <p v-else-if="busy" class="text-fg-3 text-[13px]">Ouverture du lien…</p>
    <AccessError v-else :message="error" />
  </AccessShell>
</template>
