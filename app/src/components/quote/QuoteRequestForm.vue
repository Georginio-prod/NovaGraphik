<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { usePricingGrid } from '@/composables/usePricingGrid'
import { mailtoHref } from '@/composables/useContacts'
import { captureError, track } from '@/lib/analytics'
import {
  DEADLINES,
  DEFAULT_GROUP_ICON,
  estimateQuote,
  groupPricingItems,
  quoteEmailEstimate,
  quoteRequestMessage,
  quoteServices,
  STANDARD_DEADLINE,
  visitorLanguage,
  type Deadline,
  type PricingGroup,
} from '@/lib/quote'
import { MAX_ATTACHMENT_BYTES, QUOTE_INBOX, sendQuoteRequest, type QuoteRequest } from '@/lib/quoteRequest'
import type { GridItem } from '@/lib/pricingGrid'
import { takeQuoteDraft, type QuoteDraftItem } from '@/lib/quoteDraft'
import NButton from '@/components/base/NButton.vue'
import NField from '@/components/base/NField.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSkeleton from '@/components/base/NSkeleton.vue'
import PhoneInput from '@/components/base/PhoneInput.vue'
import QuoteChoices from './QuoteChoices.vue'
import QuoteEstimatePanel from './QuoteEstimatePanel.vue'
import QuoteStep from './QuoteStep.vue'
import { useI18n } from '@/i18n'

// "Demander un devis": the visitor composes the project from the public pricing
// grid (the estimate follows each choice), then leaves contact details. The
// request is emailed with the estimate recap. Coming from the pricing page's
// calculator, it opens with that list: prestations, quantities, print sizes, event
// coverage, deadline, and the needs outside the grid in the notes.

type Status = 'editing' | 'sending' | 'sent' | 'failed'
interface FormErrors {
  name?: string
  email?: string
  phone?: string
  notes?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CHOICE_STEP_COUNT = 2
const RESET_DELAY_MS = 5000

const { t, locale } = useI18n()
const { items: pricingItems, loaded: pricingLoaded, load: loadPricing } = usePricingGrid()
onMounted(loadPricing)

const groups = computed(() => groupPricingItems(pricingItems.value))
const isLoadingChoices = computed(() => !pricingLoaded.value && !groups.value.length)
const firstDetailsStep = computed(() => (groups.value.length || isLoadingChoices.value ? CHOICE_STEP_COUNT + 1 : 1))

const activeGroupTitle = ref('')
const activeGroup = computed<PricingGroup<GridItem> | undefined>({
  get: () => groups.value.find((group) => group.title === activeGroupTitle.value) ?? groups.value[0],
  set: (group) => {
    activeGroupTitle.value = group?.title ?? ''
  },
})

const selectedIds = ref<number[]>([])
// What was set in the calculator (quantity, print size, event coverage); a prestation
// without it counts once, or one batch, one square metre, the package as it is.
const draftItems = ref<Record<number, QuoteDraftItem>>({})
const deadline = shallowRef<Deadline>(STANDARD_DEADLINE)
const selectedItems = computed(() =>
  pricingItems.value
    .filter((item) => selectedIds.value.includes(item.id))
    .map((item) => ({ ...item, ...draftItems.value[item.id] })),
)
const hasSelection = computed(() => selectedItems.value.length > 0)
const estimate = computed(() => estimateQuote(selectedItems.value, deadline.value))

const name = ref('')
const email = ref('')
const phone = ref('')
const notes = ref('')

const draft = takeQuoteDraft()
if (draft) {
  selectedIds.value = draft.items.map(({ id }) => id)
  draftItems.value = Object.fromEntries(draft.items.map((item) => [item.id, item]))
  deadline.value = DEADLINES.find(({ id }) => id === draft.deadline) ?? STANDARD_DEADLINE
  if (draft.extras.length) notes.value = t.value.quote.extrasNote(draft.extras.join(', '))
}

// Start with the first prestation picked so the estimate shows a figure right
// away; not over a list brought from the calculator, even an empty one.
const defaultSelection = () => groups.value[0]?.items.slice(0, 1).map((item) => item.id) ?? []
watch(
  groups,
  () => {
    if (!selectedIds.value.length && !draft) selectedIds.value = defaultSelection()
  },
  { immediate: true },
)
// Open the choices on the group of the first prestation brought from the calculator.
watch(
  groups,
  (loaded) => {
    if (!draft?.items.length || activeGroupTitle.value) return
    const first = loaded.find((group) => group.items.some(({ id }) => id === draft.items[0].id))
    if (first) activeGroupTitle.value = first.title
  },
  { immediate: true },
)
const attachment = shallowRef<File | null>(null)
const attachmentError = ref('')
const errors = ref<FormErrors>({})
const status = ref<Status>('editing')

let resetTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(resetTimer))

function onAttachmentChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null
  if (file && file.size > MAX_ATTACHMENT_BYTES) {
    attachmentError.value = t.value.quote.attachTooLarge
    attachment.value = null
    input.value = ''
    return
  }
  attachmentError.value = ''
  attachment.value = file
}

async function submit() {
  if (status.value === 'sending') return
  errors.value = findErrors()
  if (Object.keys(errors.value).length) return

  status.value = 'sending'
  try {
    await sendQuoteRequest(buildRequest(), attachment.value)
    confirmSent()
  } catch (error) {
    status.value = 'failed'
    captureError(error, { source: 'quote_request' })
  }
}

function findErrors(): FormErrors {
  const found: FormErrors = {}
  const { form, quote } = t.value
  if (!name.value.trim()) found.name = form.nameRequired
  const mail = email.value.trim()
  if (!mail) found.email = form.emailRequired
  else if (!EMAIL_PATTERN.test(mail)) found.email = form.emailInvalid
  if (!phone.value.trim()) found.phone = quote.phoneRequired
  if (!hasSelection.value && !notes.value.trim()) found.notes = quote.notesRequired
  return found
}

function buildRequest(): QuoteRequest {
  return {
    name: name.value.trim(),
    email: email.value.trim(),
    phone: phone.value.trim(),
    services: quoteServices(estimate.value),
    message: quoteRequestMessage(notes.value, estimate.value, deadline.value, locale.value),
    notes: notes.value.trim(),
    language: visitorLanguage(locale.value),
    estimate: quoteEmailEstimate(estimate.value, deadline.value),
  }
}

function confirmSent() {
  track('quote_request_submitted', {
    service_count: selectedItems.value.length,
    deadline_adjustment_rate: deadline.value.priceAdjustmentRate,
    has_attachment: Boolean(attachment.value),
    locale: locale.value,
  })
  status.value = 'sent'
  // A fresh form comes back on its own after a few seconds.
  clearTimeout(resetTimer)
  resetTimer = setTimeout(reset, RESET_DELAY_MS)
}

function reset() {
  clearTimeout(resetTimer)
  status.value = 'editing'
  name.value = ''
  email.value = ''
  phone.value = ''
  notes.value = ''
  attachment.value = null
  attachmentError.value = ''
  errors.value = {}
  activeGroupTitle.value = ''
  selectedIds.value = defaultSelection()
  draftItems.value = {}
  deadline.value = STANDARD_DEADLINE
}
</script>

<template>
  <div
    class="grid grid-cols-1 tab:grid-cols-[minmax(0,42fr)_minmax(0,58fr)] rounded-[24px] overflow-clip border border-line bg-nova-surface shadow-nova-md"
  >
    <QuoteEstimatePanel :estimate="estimate" :deadline="deadline" :icon="activeGroup?.icon ?? DEFAULT_GROUP_ICON" />

    <div class="p-6 tab:p-7">
      <div v-if="status === 'sent'" class="h-full min-h-[360px] flex flex-col items-center justify-center text-center" role="status">
        <div class="w-16 h-16 rounded-full bg-nova-lime grid place-items-center mb-[22px]">
          <NIcon name="check" :size="30" color="#042b16" :stroke-width="2.5" />
        </div>
        <h3 class="font-display text-[28px] font-semibold m-0 mb-2 text-fg-1">{{ t.quote.sentTitle }}</h3>
        <p class="text-[15px] text-fg-2 m-0 mb-6">{{ t.quote.sentText }}</p>
        <NButton variant="ghost" class="!rounded-full" @click="reset">{{ t.quote.newRequest }}</NButton>
      </div>

      <form v-else novalidate class="flex flex-col gap-7" @submit.prevent="submit">
        <QuoteChoices
          v-if="activeGroup"
          v-model:active-group="activeGroup"
          v-model:selected-ids="selectedIds"
          v-model:deadline="deadline"
          :groups="groups"
        />
        <div v-else-if="isLoadingChoices" class="flex flex-col gap-3" aria-hidden="true">
          <NSkeleton width="40%" height="14px" />
          <NSkeleton height="34px" radius="rounded-full" />
          <NSkeleton height="120px" />
        </div>

        <QuoteStep :number="firstDetailsStep" :title="t.quote.stepDetails">
          <div class="grid grid-cols-1 gap-4 tab:grid-cols-2">
            <NField v-model="name" :label="t.form.fullName" :placeholder="t.form.namePlaceholder" :error="errors.name" />
            <NField v-model="email" type="email" :label="t.form.email" :placeholder="t.quote.emailPlaceholder" :error="errors.email" />
            <PhoneInput v-model="phone" :label="t.form.phone" :error="errors.phone" class="tab:col-span-2" />
          </div>
        </QuoteStep>

        <QuoteStep :number="firstDetailsStep + 1" :title="t.quote.stepNotes" :hint="hasSelection ? t.common.optional : undefined">
          <div>
            <textarea
              v-model="notes"
              rows="3"
              :aria-label="t.quote.notesLabel"
              :placeholder="t.quote.notesPlaceholder"
              :aria-invalid="errors.notes ? true : undefined"
              class="w-full box-border font-sans text-sm text-fg-1 bg-nova-paper border rounded-sm px-3.5 py-3 outline-none resize-y transition-[border-color,box-shadow,background] duration-nova focus:bg-nova-surface"
              :class="
                errors.notes
                  ? 'border-err focus:border-err focus:shadow-[0_0_0_3px_rgba(192,57,43,0.15)]'
                  : 'border-line-strong focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)]'
              "
            />
            <p v-if="errors.notes" class="text-err text-[12px] mt-1.5 mb-0">{{ errors.notes }}</p>
          </div>
          <div>
            <label
              class="inline-flex max-w-full items-center gap-2.5 cursor-pointer border border-dashed border-line-strong rounded-sm px-3.5 py-2.5 text-[13px] text-fg-2 hover:border-nova-teal transition-colors duration-nova"
            >
              <NIcon name="plus" :size="16" color="#02735e" />
              <span v-if="attachment" class="text-fg-1 font-medium truncate max-w-[240px]">{{ attachment.name }}</span>
              <span v-else>{{ t.quote.attach }} <span class="text-fg-3">{{ t.quote.attachHint }}</span></span>
              <input type="file" class="hidden" @change="onAttachmentChange" />
            </label>
            <p v-if="attachmentError" class="text-err text-[12px] mt-1.5 mb-0">{{ attachmentError }}</p>
          </div>
        </QuoteStep>

        <div class="flex flex-col gap-3">
          <NButton
            type="submit"
            variant="accent"
            size="lg"
            icon="arrow-right"
            block
            class="!rounded-full"
            :disabled="status === 'sending'"
          >
            {{ status === 'sending' ? t.common.sending : t.quote.submit }}
          </NButton>
          <p class="m-0 text-center text-[12.5px] text-fg-3">{{ t.quote.responseTime }}</p>
          <p v-if="status === 'failed'" class="text-err text-[13px] m-0" role="alert">
            {{ t.quote.failed }}
            <a :href="mailtoHref(QUOTE_INBOX)" class="font-semibold underline">{{ QUOTE_INBOX }}</a>.
          </p>
        </div>
      </form>
    </div>
  </div>
</template>
