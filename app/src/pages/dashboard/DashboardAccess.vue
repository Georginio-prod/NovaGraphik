<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useAdminTeam, type AdminAccount } from '@/composables/useAdminTeam'
import { useAuth } from '@/composables/useAuth'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'
import NButton from '@/components/base/NButton.vue'

const { admins, canManage, loading, error, load, invite, remove } = useAdminTeam()
const { user } = useAuth()
onMounted(load)

const email = ref('')
const isInviting = ref(false)
const notice = ref('')

const ROLE_LABELS: Record<AdminAccount['role'], string> = { owner: 'Propriétaire', admin: 'Admin' }

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
}

function canRemove({ role, userId }: AdminAccount) {
  return canManage.value && role !== 'owner' && userId !== user.value?.id
}

async function sendInvitation() {
  if (isInviting.value) return
  isInviting.value = true
  notice.value = ''
  const invited = email.value.trim()
  if (await invite(invited)) {
    notice.value = `Invitation envoyée à ${invited}.`
    email.value = ''
  }
  isInviting.value = false
}

async function resend({ email: address }: AdminAccount) {
  notice.value = ''
  if (await invite(address)) notice.value = `Nouveau lien envoyé à ${address}.`
}

async function confirmRemove({ userId, email: address }: AdminAccount) {
  notice.value = ''
  if (!window.confirm(`Retirer l’accès de ${address} ? Son compte sera supprimé.`)) return
  if (await remove(userId)) notice.value = `${address} n’a plus accès au tableau de bord.`
}
</script>

<template>
  <NEyebrow>Tableau de bord</NEyebrow>
  <h1 class="font-display text-[32px] font-semibold mt-1.5 mb-0 text-fg-1">Accès</h1>
  <p class="text-[13.5px] text-fg-3 my-1 mb-[22px] max-w-[720px]">
    Les personnes qui peuvent gérer le site. Chacune se connecte avec son propre compte, protégé par un code sur son
    téléphone. Les inscriptions sont fermées : on n’entre que sur invitation.
  </p>

  <form
    v-if="canManage"
    class="bg-nova-surface border border-line rounded-lg p-5 shadow-nova-xs mb-6 max-w-[720px]"
    @submit.prevent="sendInvitation"
  >
    <label class="block text-[11px] font-semibold tracking-wider uppercase text-fg-2">Inviter une personne</label>
    <div class="flex gap-2.5 mt-2 flex-wrap">
      <input
        v-model="email"
        type="email"
        required
        placeholder="prenom@exemple.com"
        class="flex-1 min-w-[220px] box-border font-sans text-sm text-fg-1 bg-nova-paper border border-line-strong rounded-sm px-3.5 py-3 outline-none focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)]"
      />
      <NButton variant="accent" icon="mail">{{ isInviting ? 'Envoi…' : 'Envoyer l’invitation' }}</NButton>
    </div>
    <p class="text-[12.5px] text-fg-3 mt-2.5 mb-0">
      Elle reçoit un e-mail pour choisir son mot de passe, puis active la double authentification. Elle pourra tout
      modifier sur le site, mais pas inviter ni retirer d’autres personnes.
    </p>
  </form>

  <p v-if="notice" class="text-ok text-[13px] mb-4 flex items-center gap-1.5"><NIcon name="check" :size="15" /> {{ notice }}</p>
  <p v-if="error" class="text-err text-[13px] mb-4">{{ error }}</p>
  <p v-if="loading" class="text-fg-3">Chargement…</p>

  <ul v-else class="list-none m-0 p-0 grid gap-2.5 max-w-[720px]">
    <li
      v-for="admin in admins"
      :key="admin.userId"
      class="bg-nova-surface border border-line rounded-lg px-5 py-4 shadow-nova-xs flex items-center gap-4 flex-wrap"
    >
      <div class="min-w-0 flex-1">
        <div class="font-semibold text-fg-1 text-[15px] truncate">
          {{ admin.email }}
          <span v-if="admin.userId === user?.id" class="text-fg-3 font-normal text-[13px]">(vous)</span>
        </div>
        <div class="text-[12.5px] text-fg-3">{{ ROLE_LABELS[admin.role] }} · depuis le {{ fmtDate(admin.createdAt) }}</div>
      </div>
      <span
        class="rounded-full text-[10.5px] font-bold px-2 py-0.5 shrink-0"
        :class="admin.isActive ? 'bg-ok/15 text-ok' : 'bg-warn/15 text-warn'"
      >{{ admin.isActive ? 'Compte protégé' : 'En attente d’activation' }}</span>
      <button
        v-if="canManage && !admin.isActive && admin.role !== 'owner'"
        type="button"
        class="text-[12.5px] font-semibold text-fg-2 hover:text-nova-teal"
        @click="resend(admin)"
      >
        Renvoyer le lien
      </button>
      <button v-if="canRemove(admin)" type="button" class="p-2 text-fg-3 hover:text-err" title="Retirer l’accès" @click="confirmRemove(admin)">
        <NIcon name="trash-2" :size="16" />
      </button>
    </li>
  </ul>
</template>
