<script setup lang="ts">
import { computed, onMounted, ref, type Component } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { useDashboardAccess, type AccessStep } from '@/composables/useDashboardAccess'
import { dashboardPath } from '@/lib/dashboardPaths'
import { track } from '@/lib/analytics'
import AccessShell from '@/components/dashboard/access/AccessShell.vue'
import AccessError from '@/components/dashboard/access/AccessError.vue'
import PasswordStep from '@/components/dashboard/access/PasswordStep.vue'
import TotpEnrollStep from '@/components/dashboard/access/TotpEnrollStep.vue'
import TotpVerifyStep from '@/components/dashboard/access/TotpVerifyStep.vue'

// Password, then double authentication (turned on at the first sign-in), then
// the dashboard. Reopening the page resumes at the step the session is at.
type ShownStep = Exclude<AccessStep, 'granted'>

const STEPS: Record<ShownStep, { title: string; intro: string; component: Component }> = {
  password: {
    title: 'Connexion',
    intro: 'Accédez au tableau de bord pour gérer le contenu du site.',
    component: PasswordStep,
  },
  enroll: {
    title: 'Double authentification',
    intro: 'Protégez votre compte : à chaque connexion, un code de votre téléphone sera demandé en plus du mot de passe.',
    component: TotpEnrollStep,
  },
  verify: {
    title: 'Code de vérification',
    intro: 'Ouvrez votre application d’authentification et saisissez le code affiché pour Nova Graphik.',
    component: TotpVerifyStep,
  },
}
const NOT_AN_ADMIN = 'Ce compte n’a pas accès au tableau de bord.'

const router = useRouter()
const route = useRoute()
const { logout } = useAuth()
const { nextStep, hasAccess } = useDashboardAccess()

const step = ref<ShownStep | null>(null)
const error = ref('')
const shown = computed(() => (step.value ? STEPS[step.value] : null))

onMounted(advance)

async function advance() {
  error.value = ''
  try {
    const next = await nextStep()
    if (next === 'granted') await enterDashboard()
    else step.value = next
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Connexion impossible. Réessayez.'
    step.value = 'password'
  }
}

async function enterDashboard() {
  if (!(await hasAccess())) return refuse()
  track('admin_logged_in')
  const redirect = route.query.redirect
  await router.push(typeof redirect === 'string' ? redirect : dashboardPath())
}

async function refuse() {
  await logout()
  step.value = 'password'
  error.value = NOT_AN_ADMIN
}

async function switchAccount() {
  await logout()
  step.value = 'password'
}
</script>

<template>
  <AccessShell v-if="shown" :title="shown.title" :intro="shown.intro">
    <AccessError :message="error" class="mt-0! mb-3!" />
    <component :is="shown.component" :key="step" @done="advance" />
    <button
      v-if="step !== 'password'"
      type="button"
      class="block mt-4 text-[12.5px] text-fg-3 hover:text-nova-teal"
      @click="switchAccount"
    >
      Se connecter avec un autre compte
    </button>
  </AccessShell>
</template>
