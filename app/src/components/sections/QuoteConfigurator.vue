<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { TransitionPresets, useTransition } from '@vueuse/core'
import { usePricingItems } from '@/composables/useEditable'
import { useContacts, whatsappHref } from '@/composables/useContacts'
import { track } from '@/lib/analytics'
import {
  DEADLINES,
  QUOTE_SUMMARY_PARAM,
  estimateQuote,
  formatPrice,
  formatRange,
  formatSurchargeRate,
  groupPricingItems,
  parsePrice,
  quoteSummary,
  type Deadline,
} from '@/lib/quote'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NPill from '@/components/base/NPill.vue'

// Quote configurator (the "motion" quote section closing every page): the visitor
// composes a project from the public pricing grid and the estimate follows each
// choice; an imposed deadline adds its surcharge. The recap leaves on WhatsApp or
// prefilled in the contact form.

const TOTAL_TWEEN_MS = 650
// While the total tweens, amounts are shown rounded to this step so digits don't flicker.
const TWEEN_DISPLAY_STEP_FCFA = 100

const { items: pricingItems, load: loadPricing } = usePricingItems()
const { phone } = useContacts()
onMounted(loadPricing)

const groups = computed(() => groupPricingItems(pricingItems.value))
const activeGroupTitle = ref('')
const activeGroup = computed(
  () => groups.value.find((group) => group.title === activeGroupTitle.value) ?? groups.value[0],
)

const selectedIds = ref<number[]>([])
const deadline = shallowRef<Deadline>(DEADLINES[0])

// Start with the first prestation picked so the estimate shows a figure right away.
watch(
  groups,
  (current) => {
    const firstItem = current[0]?.items[0]
    if (firstItem && !selectedIds.value.length) selectedIds.value = [firstItem.id]
  },
  { immediate: true },
)

const selectedItems = computed(() => pricingItems.value.filter((item) => selectedIds.value.includes(item.id)))
const estimate = computed(() => estimateQuote(selectedItems.value, deadline.value))
const summary = computed(() => quoteSummary(estimate.value, deadline.value))

const tweenOptions = { duration: TOTAL_TWEEN_MS, transition: TransitionPresets.easeOutCubic }
const tweenedMin = useTransition(() => estimate.value.total?.min ?? 0, tweenOptions)
const tweenedMax = useTransition(() => estimate.value.total?.max ?? 0, tweenOptions)
const roundToStep = (amount: number) => Math.round(amount / TWEEN_DISPLAY_STEP_FCFA) * TWEEN_DISPLAY_STEP_FCFA

const totalLabel = computed(() => {
  if (!selectedItems.value.length) return 'Choisissez une prestation'
  if (!estimate.value.total) return 'Sur devis'
  return formatRange({ min: roundToStep(tweenedMin.value), max: roundToStep(tweenedMax.value) })
})

const whatsappLink = computed(() => whatsappHref(phone.value, summary.value))
const contactLink = computed(() => `/contact?${QUOTE_SUMMARY_PARAM}=${encodeURIComponent(summary.value)}`)

function isSelected(id: number) {
  return selectedIds.value.includes(id)
}

function toggleItem(id: number) {
  selectedIds.value = isSelected(id)
    ? selectedIds.value.filter((selectedId) => selectedId !== id)
    : [...selectedIds.value, id]
}

function shareEstimate(channel: 'whatsapp' | 'contact') {
  track('quote_estimate_shared', {
    channel,
    line_count: selectedItems.value.length,
    has_deadline_surcharge: Boolean(estimate.value.surcharge),
  })
}
</script>

<template>
  <section class="py-16 tab:py-24 bg-nova-paper" aria-labelledby="quote-configurator-title">
    <NContainer>
      <div class="grid gap-10 desk:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] items-start">
        <div class="flex flex-col gap-4">
          <NEyebrow>Estimation instantanée</NEyebrow>
          <h2
            id="quote-configurator-title"
            class="m-0 font-display font-semibold text-[clamp(32px,4.2vw,52px)] leading-[1.02] tracking-tight text-fg-1"
          >Donnons vie à votre marque.</h2>
          <p class="m-0 text-[16px] leading-relaxed text-fg-2">
            Composez votre projet : l'estimation suit chaque choix. Nous répondons sous 24 h avec une proposition sur mesure.
          </p>
          <p class="m-0 text-[14px] leading-relaxed text-fg-2">
            Prix « à partir de » issus de notre
            <RouterLink to="/grille-tarifaire" class="text-nova-teal font-semibold">grille tarifaire</RouterLink>.
            Un délai imposé ajoute {{ formatSurchargeRate(DEADLINES[1].surchargeRate) }}.
          </p>
        </div>

        <div
          v-if="groups.length"
          class="grid tab:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] rounded-[24px] overflow-hidden border border-line bg-nova-surface shadow-nova-md"
        >
          <div class="relative overflow-hidden bg-nova-navy-900 p-6 tab:p-7 flex flex-col gap-5 text-fg-on-dark-2">
            <img
              src="/assets/compass-mark-white.png"
              alt=""
              class="absolute -right-16 -top-16 w-64 opacity-[0.08] pointer-events-none"
            />
            <div class="relative w-12 h-12 rounded-full bg-white/10 grid place-items-center text-nova-lime">
              <NIcon :name="activeGroup.icon" :size="22" />
            </div>
            <div class="relative">
              <div class="font-glyphic text-[11px] font-semibold tracking-[0.2em] uppercase text-fg-on-dark-3">Estimation</div>
              <div
                class="font-display text-[clamp(30px,3.2vw,42px)] font-semibold leading-[1.1] text-nova-lime mt-1"
                aria-live="polite"
              >{{ totalLabel }}</div>
              <div v-if="estimate.hasOnQuote" class="text-[12.5px] mt-1">hors éléments sur devis</div>
            </div>
            <ul class="relative list-none m-0 p-0 flex flex-col gap-2.5 text-[14px]">
              <li
                v-for="line in estimate.lines"
                :key="line.name"
                class="flex justify-between gap-3 border-b border-nova-line-dark pb-2.5"
              >
                <span>{{ line.name }}</span>
                <span class="text-white whitespace-nowrap">{{ formatPrice(line.price) }}</span>
              </li>
              <li class="flex justify-between gap-3">
                <span>Délai : {{ deadline.label }}</span>
                <span v-if="estimate.surcharge" class="text-nova-lime whitespace-nowrap">
                  {{ formatSurchargeRate(deadline.surchargeRate) }} · {{ formatRange(estimate.surcharge) }}
                </span>
                <span v-else class="text-white whitespace-nowrap">sans supplément</span>
              </li>
            </ul>
          </div>

          <div class="p-6 tab:p-7 flex flex-col gap-6">
            <fieldset class="m-0 p-0 border-0 flex flex-col gap-3 min-w-0">
              <legend class="text-[13px] font-semibold text-fg-1 mb-3">1. Votre projet</legend>
              <div class="flex gap-2 flex-wrap">
                <NPill
                  v-for="group in groups"
                  :key="group.title"
                  type="button"
                  :active="group.title === activeGroup.title"
                  :aria-pressed="group.title === activeGroup.title"
                  @click="activeGroupTitle = group.title"
                >{{ group.title }}</NPill>
              </div>
              <div class="grid gap-2 tab:grid-cols-2">
                <button
                  v-for="item in activeGroup.items"
                  :key="item.id"
                  type="button"
                  :aria-pressed="isSelected(item.id)"
                  class="text-left rounded-md border px-3.5 py-3 min-h-11 flex gap-3 items-start cursor-pointer transition-colors duration-nova"
                  :class="
                    isSelected(item.id)
                      ? 'bg-nova-navy border-nova-navy text-white'
                      : 'bg-nova-surface border-line-strong text-fg-1 hover:border-nova-teal'
                  "
                  @click="toggleItem(item.id)"
                >
                  <NIcon :name="isSelected(item.id) ? 'check' : 'plus'" :size="16" class="mt-0.5 shrink-0" />
                  <span class="flex flex-col gap-0.5">
                    <span class="text-[14px] font-semibold leading-snug">{{ item.name }}</span>
                    <span class="text-[12.5px]" :class="isSelected(item.id) ? 'text-fg-on-dark-2' : 'text-fg-2'">
                      {{ formatPrice(parsePrice(item.price)) }}
                    </span>
                  </span>
                </button>
              </div>
            </fieldset>

            <fieldset class="m-0 p-0 border-0 min-w-0">
              <legend class="text-[13px] font-semibold text-fg-1 mb-3">2. Le délai</legend>
              <div class="flex gap-2 flex-wrap">
                <NPill
                  v-for="option in DEADLINES"
                  :key="option.label"
                  type="button"
                  :active="option === deadline"
                  :aria-pressed="option === deadline"
                  @click="deadline = option"
                >
                  {{ option.label }}
                  <template v-if="option.surchargeRate"> · {{ formatSurchargeRate(option.surchargeRate) }}</template>
                </NPill>
              </div>
            </fieldset>

            <div class="flex flex-col gap-2.5 mt-auto">
              <a
                v-magnetic
                :href="whatsappLink"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center justify-center gap-2 rounded-full bg-nova-lime text-[#042b16] font-semibold text-[15px] px-6 py-[15px] no-underline shadow-nova-lime transition-[filter] duration-nova hover:brightness-105"
                @click="shareEstimate('whatsapp')"
              >Envoyer sur WhatsApp <NIcon name="arrow-up-right" :size="17" /></a>
              <NButton variant="ghost" size="lg" :to="contactLink" class="!rounded-full" @click="shareEstimate('contact')">
                Demander le devis détaillé
              </NButton>
            </div>
          </div>
        </div>

        <div v-else class="flex gap-3.5 flex-wrap desk:pt-10">
          <NButton v-magnetic variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full">Demander un devis</NButton>
          <NButton variant="ghost" size="lg" to="/grille-tarifaire" class="!rounded-full">Voir la grille tarifaire</NButton>
        </div>
      </div>
    </NContainer>
  </section>
</template>
