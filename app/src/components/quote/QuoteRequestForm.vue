<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { usePricingGrid } from '@/composables/usePricingGrid'
import { mailtoHref } from '@/composables/useContacts'
import { captureError, track } from '@/lib/analytics'
import {
  STANDARD_DEADLINE,
  deadlineById,
  estimateQuote,
  quoteEmailEstimate,
  quoteRequestMessage,
  quoteServices,
  visitorLanguage,
} from '@/lib/quote'
import { MAX_ATTACHMENT_BYTES, QUOTE_INBOX, sendQuoteRequest, type QuoteRequest } from '@/lib/quoteRequest'
import { quoteItems } from '@/lib/pricingCalculator'
import { CALCULATOR_SECTION_ID, saveQuoteDraft, takeQuoteDraft, type QuoteDraft } from '@/lib/quoteDraft'
import NButton from '@/components/base/NButton.vue'
import NField from '@/components/base/NField.vue'
import NIcon from '@/components/base/NIcon.vue'
import PhoneInput from '@/components/base/PhoneInput.vue'
import QuoteListRecap from './QuoteListRecap.vue'
import QuoteStep from './QuoteStep.vue'
import { useI18n } from '@/i18n'

// "Demander un devis": the visitor describes the project and leaves contact details.
// Prices live on the pricing page only: a list composed in its calculator comes along
// with the request, and its estimate is emailed with it.

type Status = 'editing' | 'sending' | 'sent' | 'failed'
interface FormErrors {
  name?: string
  email?: string
  phone?: string
  notes?: string
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RESET_DELAY_MS = 5000

const { t, locale, localePath } = useI18n()
const router = useRouter()

const draft = shallowRef<QuoteDraft | null>(takeQuoteDraft())
const { items: pricingItems, load: loadPricing } = usePricingGrid()
onMounted(() => {
  if (draft.value) loadPricing()
})

const itemsById = computed(() => new Map(pricingItems.value.map((item) => [item.id, item])))
const deadline = computed(() => (draft.value ? deadlineById(draft.value.deadline) : STANDARD_DEADLINE))
const estimate = computed(() =>
  estimateQuote(quoteItems(draft.value?.items ?? [], draft.value?.extras ?? [], itemsById.value), deadline.value),
)
const hasList = computed(() => estimate.value.lines.length > 0)

const name = ref('')
const email = ref('')
const phone = ref('')
const notes = ref('')

const attachment = shallowRef<File | null>(null)
const attachmentError = ref('')
const errors = ref<FormErrors>({})
const status = ref<Status>('editing')

let resetTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(resetTimer))

/** Back to the calculator, which opens with the list as it is. */
function editList() {
  if (draft.value) saveQuoteDraft(draft.value)
  router.push({ path: localePath('/grille-tarifaire'), hash: `#${CALCULATOR_SECTION_ID}` })
}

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
  if (!hasList.value && !notes.value.trim()) found.notes = quote.notesRequired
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
    service_count: estimate.value.lines.length,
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
  draft.value = null
}
</script>

<template>
  <div class="rounded-[24px] border border-line bg-nova-surface shadow-nova-md p-6 tab:p-8">
    <div v-if="status === 'sent'" class="h-full min-h-[360px] flex flex-col items-center justify-center text-center" role="status">
      <div class="w-16 h-16 rounded-full bg-nova-lime grid place-items-center mb-[22px]">
        <NIcon name="check" :size="30" color="#042b16" :stroke-width="2.5" />
      </div>
      <h3 class="font-display text-[28px] font-semibold m-0 mb-2 text-fg-1">{{ t.quote.sentTitle }}</h3>
      <p class="text-[15px] text-fg-2 m-0 mb-6">{{ t.quote.sentText }}</p>
      <NButton variant="ghost" class="!rounded-full" @click="reset">{{ t.quote.newRequest }}</NButton>
    </div>

    <form v-else novalidate class="flex flex-col gap-7" @submit.prevent="submit">
      <QuoteListRecap v-if="hasList" :lines="estimate.lines" :deadline="deadline" @edit="editList" />

      <QuoteStep :number="1" :title="t.quote.stepDetails">
        <div class="grid grid-cols-1 gap-4 tab:grid-cols-2">
          <NField v-model="name" :label="t.form.fullName" :placeholder="t.form.namePlaceholder" :error="errors.name" />
          <NField v-model="email" type="email" :label="t.form.email" :placeholder="t.quote.emailPlaceholder" :error="errors.email" />
          <PhoneInput v-model="phone" :label="t.form.phone" :error="errors.phone" class="tab:col-span-2" />
        </div>
      </QuoteStep>

      <QuoteStep :number="2" :title="hasList ? t.quote.stepNotes : t.quote.stepProject" :hint="hasList ? t.common.optional : undefined">
        <div>
          <textarea
            v-model="notes"
            rows="5"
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
</template>
