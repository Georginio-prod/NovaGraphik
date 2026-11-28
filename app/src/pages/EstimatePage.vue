<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { usePricingItems } from '@/composables/useEditable'
import { useViewport } from '@/composables/useViewport'
import { estimate, estimateSummary, formatPrice, formatRange } from '@/lib/estimate'
import { whatsappMessage } from '@/lib/whatsapp'
import { track } from '@/lib/analytics'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import WhatsAppButton from '@/components/base/WhatsAppButton.vue'

const router = useRouter()
const { isMobile } = useViewport()
const { items: pricingItems, loaded, load } = usePricingItems()
onMounted(load)

const groups = computed(() => [...new Set(pricingItems.value.map((item) => item.group_title).filter(Boolean))])
const activeGroup = ref('')
watch(groups, (titles) => {
  if (!activeGroup.value && titles.length) activeGroup.value = titles[0]
}, { immediate: true })
const groupItems = computed(() => pricingItems.value.filter((item) => item.group_title === activeGroup.value))

const selectedIds = ref<number[]>([])
const selectedItems = computed(() => pricingItems.value.filter((item) => selectedIds.value.includes(item.id)))
function toggleItem(id: number) {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((selected) => selected !== id)
    : [...selectedIds.value, id]
}
const countInGroup = (group: string) => selectedItems.value.filter((item) => item.group_title === group).length

const DELAYS = [
  { label: 'Standard', hint: 'Le délai habituel de la prestation' },
  { label: 'Urgent', hint: 'Moins d’une semaine, peut modifier le prix' },
]
const delay = ref(DELAYS[0].label)

const result = computed(() => estimate(selectedItems.value))
const hasSelection = computed(() => selectedItems.value.length > 0)
const summary = computed(() => estimateSummary(result.value, delay.value))
const totalLabel = computed(() => (result.value.total ? formatRange(result.value.total) : 'Sur devis'))

const STEPS = ['Service', 'Prestations', 'Délai', 'Envoi']
const doneSteps = computed(() => [Boolean(activeGroup.value), hasSelection.value, hasSelection.value, false])
const currentStep = computed(() => doneSteps.value.findIndex((done) => !done))

// The quote form uses its own service list: send the closest one.
const CONTACT_SERVICE_FOR_GROUP: Record<string, string> = {
  'Identité visuelle': 'Identité visuelle',
  'Supports imprimés': 'Supports imprimés',
  'Supports numériques': 'Réseaux sociaux',
  'Design web & digital': 'Site web (UX/UI)',
}
const contactServices = computed(() => [
  ...new Set(selectedItems.value.map((item) => CONTACT_SERVICE_FOR_GROUP[item.group_title] ?? 'Autre')),
])

function requestDetailedQuote() {
  track('estimate_completed', { channel: 'quote_form', item_count: selectedItems.value.length })
  router.push({
    path: '/contact',
    query: { services: contactServices.value.join(','), message: summary.value },
  })
}
</script>

<template>
  <div class="bg-nova-paper" :class="isMobile && hasSelection && 'pb-[190px]'">
    <NContainer>
      <div class="pt-12 tab:pt-16 pb-16 tab:pb-24">
        <NEyebrow class="mb-3">Estimation gratuite</NEyebrow>
        <h1 class="font-sans font-extrabold font-wide text-[clamp(32px,4.4vw,52px)] leading-[1.05] tracking-tight text-fg-1 m-0">
          Estimer mon projet
        </h1>
        <p class="text-[17px] text-fg-2 mt-3 mb-10 max-w-[620px]">
          Une fourchette de prix en une minute, calculée depuis notre grille tarifaire. Le devis détaillé suit sous 24 h.
        </p>

        <div class="grid gap-10 items-start grid-cols-1 desk:grid-cols-[200px_minmax(0,1fr)_380px]">
          <ol class="hidden desk:flex flex-col gap-1 list-none m-0 p-0" aria-label="Étapes">
            <li
              v-for="(step, i) in STEPS"
              :key="step"
              class="flex items-center gap-3.5 h-12 text-[15px]"
              :class="i === currentStep ? 'text-fg-1 font-bold' : 'text-fg-2'"
              :aria-current="i === currentStep ? 'step' : undefined"
            >
              <span
                class="w-7 h-7 rounded-full grid place-items-center text-[13px] font-bold border-[1.5px]"
                :class="doneSteps[i]
                  ? 'bg-nova-teal border-nova-teal text-white'
                  : i === currentStep ? 'bg-fg-1 border-fg-1 text-nova-paper' : 'border-line-strong'"
              >
                <NIcon v-if="doneSteps[i]" name="check" :size="14" />
                <template v-else>{{ i + 1 }}</template>
              </span>
              {{ step }}
            </li>
          </ol>

          <div class="bg-nova-card border border-line rounded-md p-6 tab:p-8 flex flex-col gap-8">
            <fieldset class="border-0 p-0 m-0">
              <legend class="text-[17px] font-bold text-fg-1 mb-3.5">Quel service ?</legend>
              <div class="flex flex-wrap gap-2.5">
                <button
                  v-for="group in groups"
                  :key="group"
                  type="button"
                  :aria-pressed="group === activeGroup"
                  class="h-10 px-4 rounded-full border-[1.5px] text-[15px] font-medium cursor-pointer transition-colors duration-nova"
                  :class="group === activeGroup ? 'bg-nova-navy-900 border-nova-navy-900 text-white' : 'bg-transparent border-line-strong text-fg-1 hover:border-fg-2'"
                  @click="activeGroup = group"
                >
                  {{ group }}<span v-if="countInGroup(group)" class="ml-2 text-nova-lime">{{ countInGroup(group) }}</span>
                </button>
              </div>
              <p v-if="loaded && !groups.length" class="text-fg-2 text-[15px] mt-3">
                La grille tarifaire est momentanément indisponible. Écrivez-nous, nous vous répondons sous 24 h.
              </p>
            </fieldset>

            <fieldset class="border-0 p-0 m-0">
              <legend class="text-[17px] font-bold text-fg-1 mb-3.5">Que faut-il créer ?</legend>
              <div class="flex flex-col">
                <label
                  v-for="item in groupItems"
                  :key="item.id"
                  class="flex items-start gap-3.5 py-3.5 border-b border-line cursor-pointer last:border-b-0"
                >
                  <input
                    type="checkbox"
                    class="mt-1 w-5 h-5 accent-nova-teal shrink-0 cursor-pointer"
                    :checked="selectedIds.includes(item.id)"
                    @change="toggleItem(item.id)"
                  />
                  <span class="flex-1">
                    <span class="block text-[16px] font-semibold text-fg-1">{{ item.name }}</span>
                    <span v-if="item.description" class="block text-[14px] text-fg-2 mt-0.5">{{ item.description }}</span>
                  </span>
                  <span class="text-[14px] font-semibold text-fg-2 whitespace-nowrap">{{ item.price }}</span>
                </label>
              </div>
            </fieldset>

            <fieldset class="border-0 p-0 m-0">
              <legend class="text-[17px] font-bold text-fg-1 mb-3.5">Délai souhaité</legend>
              <div class="grid grid-cols-1 tab:grid-cols-2 gap-3">
                <label
                  v-for="option in DELAYS"
                  :key="option.label"
                  class="rounded-md border-[1.5px] px-4 py-3.5 cursor-pointer"
                  :class="delay === option.label ? 'border-fg-1 shadow-[inset_0_0_0_1px_var(--color-fg-1)]' : 'border-line-strong'"
                >
                  <input v-model="delay" type="radio" name="delay" :value="option.label" class="sr-only" />
                  <span class="block text-[16px] font-bold text-fg-1">{{ option.label }}</span>
                  <span class="block text-[14px] text-fg-2">{{ option.hint }}</span>
                </label>
              </div>
            </fieldset>
          </div>

          <aside
            class="bg-nova-navy-900 text-white flex flex-col gap-4"
            :class="isMobile
              ? 'fixed inset-x-0 bottom-0 z-40 rounded-t-[14px] px-5 pt-5 pb-[max(20px,env(safe-area-inset-bottom))]'
              : 'rounded-md p-8 desk:sticky desk:top-24'"
            :hidden="isMobile && !hasSelection"
            aria-live="polite"
          >
            <p class="text-[15px] text-fg-on-dark-2 m-0">Estimation</p>
            <p class="font-sans font-extrabold font-wide text-[clamp(24px,2.4vw,32px)] leading-tight m-0">
              {{ hasSelection ? totalLabel : 'Choisissez une prestation' }}
            </p>
            <p v-if="result.hasOnQuote" class="text-[14px] text-fg-on-dark-2 m-0">Certains éléments sont chiffrés sur devis.</p>

            <ul v-if="hasSelection && !isMobile" class="list-none m-0 p-0 border-t border-nova-line-dark pt-4 flex flex-col gap-2.5 text-[14px] text-fg-on-dark-2">
              <li v-for="line in result.lines" :key="line.name" class="flex justify-between gap-4">
                <span>{{ line.name }}</span>
                <span class="whitespace-nowrap">{{ formatPrice(line.price) }}</span>
              </li>
            </ul>

            <div class="flex gap-2.5" :class="isMobile ? 'flex-row' : 'flex-col'">
              <NButton variant="accent" size="lg" :class="isMobile && 'flex-1'" :disabled="!hasSelection" @click="requestDetailedQuote">
                {{ isMobile ? 'Continuer' : 'Recevoir le devis détaillé' }}
              </NButton>
              <WhatsAppButton
                tone="onDark"
                size="lg"
                :class="isMobile && 'flex-1'"
                :message="whatsappMessage.estimate(summary)"
                source="estimate"
              >{{ isMobile ? 'WhatsApp' : 'Continuer sur WhatsApp' }}</WhatsAppButton>
            </div>
            <p v-if="!isMobile" class="text-[13px] leading-relaxed text-fg-on-dark-2 m-0">
              Fourchette indicative, hors impression spéciale et livraison. Le devis détaillé confirme le prix.
            </p>
          </aside>
        </div>
      </div>
    </NContainer>
  </div>
</template>
