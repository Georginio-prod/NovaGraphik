<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { api } from '@/lib/api'
import { createOrder } from '@/composables/useOrders'
import { track } from '@/lib/analytics'
import { promoUrl } from '@/lib/site'
import type { Promotion, PromoCode } from '@/lib/api'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'
import NButton from '@/components/base/NButton.vue'
import NField from '@/components/base/NField.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import NQrCode from '@/components/base/NQrCode.vue'
import PhoneInput from '@/components/base/PhoneInput.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useSeo } from '@/composables/useSeo'
import { useI18n, useLocalizedRow } from '@/i18n'

const route = useRoute()
const { t, locale, localePath } = useI18n()
// French row (what Nova and the merchant read in orders) and its version in the current language.
const row = ref<Promotion | null>(null)
const promo = useLocalizedRow(row)
const loading = ref(true)
const notFound = ref(false)

useSeo({
  title: () => promo.value?.title,
  description: () => promo.value?.subtitle || promo.value?.details || undefined,
  image: () => promo.value?.image || undefined,
  noindex: () => notFound.value,
})

const codes = computed<PromoCode[]>(() => (promo.value?.codes || []).filter((c) => c.code))
// QR code: the explicit target if set, otherwise this promotion's page on the
// live site so a scan always lands somewhere useful.
const qrValue = computed(() => promo.value?.qr_target?.trim() || (promo.value ? promoUrl(promo.value.slug, locale.value) : ''))

async function load(opts?: { silent?: boolean }) {
  const silent = opts?.silent ?? false
  if (!silent) {
    loading.value = true
    notFound.value = false
  }
  try {
    const slug = String(route.params.slug)
    const data = await api.get<{ item: Promotion }>(`/promotions/${slug}`)
    row.value = data.item
    selectedCode.value = (data.item.codes || []).find((c) => c.code)?.code || ''
  } catch {
    if (!silent) notFound.value = true
  } finally {
    if (!silent) loading.value = false
  }
}

function onVisible() {
  if (document.visibilityState === 'visible' && promo.value) void load({ silent: true })
}
onMounted(() => {
  void load()
  document.addEventListener('visibilitychange', onVisible)
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))
watch(() => route.params.slug, () => load())

// ── Order form ──────────────────────────────────────────────────────────────
const selectedCode = ref('')
const name = ref('')
const email = ref('')
const phone = ref('')
const message = ref('')
const errors = ref<{ name?: string; email?: string; phone?: string }>({})
const sending = ref(false)
const sent = ref(false)
const sendError = ref('')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function copyCode(code: string) {
  navigator.clipboard?.writeText(code).catch(() => {})
}

function validate() {
  const next: typeof errors.value = {}
  const { form } = t.value
  if (!name.value.trim()) next.name = form.nameRequired
  const mail = email.value.trim()
  if (!mail) next.email = form.emailRequired
  else if (!EMAIL_RE.test(mail)) next.email = form.emailInvalid
  if (!phone.value.trim()) next.phone = form.phoneRequired
  errors.value = next
  return Object.keys(next).length === 0
}

async function submit() {
  if (!row.value || sending.value) return
  if (!validate()) return
  sending.value = true
  sendError.value = ''
  try {
    await createOrder(
      {
        promotion_id: row.value.id > 0 ? row.value.id : null,
        promotion_title: row.value.title,
        promo_code: selectedCode.value || '',
        offer_label: row.value.codes?.find((c) => c.code === selectedCode.value)?.label || '',
        customer_name: name.value.trim(),
        customer_email: email.value.trim(),
        customer_phone: phone.value.trim(),
        message: message.value.trim(),
      },
      row.value.merchant_email || '',
    )
    track('promotion_order_submitted', { promotion_slug: row.value.slug, has_promo_code: Boolean(selectedCode.value), locale: locale.value })
    sent.value = true
  } catch {
    sendError.value = t.value.promotion.failed
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div>
    <div v-if="loading" class="py-32 text-center text-fg-3">{{ t.common.loading }}</div>

    <div v-else-if="notFound" class="py-32 text-center">
      <h1 class="font-display text-3xl font-semibold text-fg-1 mb-3">{{ t.promotion.notFound }}</h1>
      <RouterLink :to="localePath('/promotions')" class="text-nova-teal font-semibold">{{ t.promotion.backToPromotions }}</RouterLink>
    </div>

    <template v-else-if="promo">
      <!-- Hero -->
      <section class="bg-nova-navy-900 text-white">
        <NContainer>
          <div class="grid items-center gap-8 tab:gap-12 py-10 tab:py-16 grid-cols-1 desk:grid-cols-[1.1fr_1fr]">
            <div>
              <RouterLink :to="localePath('/promotions')" class="inline-flex items-center gap-1.5 text-fg-on-dark-2 text-[13px] hover:text-white mb-5">
                <NIcon name="arrow-left" :size="15" /> {{ t.promotion.allPromotions }}
              </RouterLink>
              <NEyebrow class="!text-nova-lime">{{ promo.category }}<template v-if="promo.merchant_name"> · {{ promo.merchant_name }}</template></NEyebrow>
              <h1 class="font-display text-[38px] tab:text-[48px] font-semibold leading-[1.05] tracking-tight mt-3 mb-4">{{ promo.title }}</h1>
              <p v-if="promo.subtitle" class="text-[17px] text-fg-on-dark-2 leading-relaxed m-0 max-w-[560px]">{{ promo.subtitle }}</p>
              <div v-if="promo.valid_until" class="inline-flex items-center gap-2 mt-6 rounded-full bg-white/10 px-4 py-2 text-[13px] text-white">
                <NIcon name="calendar" :size="15" /> {{ t.promotion.validUntil(promo.valid_until) }}
              </div>
            </div>
            <div class="rounded-xl overflow-hidden shadow-nova-lg">
              <NPlaceholder :idx="0" :height="360" radius="rounded-none" :src="promo.image || undefined" :label="t.promotion.imageLabel" />
            </div>
          </div>
        </NContainer>
      </section>

      <section class="py-12 tab:py-16 bg-nova-paper">
        <NContainer>
          <div class="grid gap-10 tab:gap-14 grid-cols-1 desk:grid-cols-[1.2fr_1fr] items-start">
            <!-- Left: details + codes -->
            <div>
              <template v-if="promo.details">
                <NEyebrow>{{ t.promotion.details }}</NEyebrow>
                <p class="text-[15.5px] leading-relaxed text-fg-2 mt-3 whitespace-pre-line">{{ promo.details }}</p>
              </template>

              <div v-if="codes.length" class="mt-9">
                <NEyebrow>{{ t.promotion.codesTitle }}</NEyebrow>
                <p class="text-[13.5px] text-fg-3 mt-1.5 mb-4">{{ t.promotion.codesIntroBefore }} <strong class="text-nova-teal">NOVA</strong>{{ t.promotion.codesIntroAfter }}</p>
                <div class="grid gap-3 grid-cols-1 tab:grid-cols-2">
                  <div
                    v-for="c in codes"
                    :key="c.code"
                    class="rounded-lg border p-4 transition-[border-color,box-shadow] duration-nova cursor-pointer"
                    :class="selectedCode === c.code ? 'border-nova-teal shadow-nova-sm bg-nova-surface' : 'border-line bg-nova-surface hover:border-nova-teal/60'"
                    @click="selectedCode = c.code"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <span class="font-mono font-semibold tracking-wide text-nova-teal text-[15px]">{{ c.code }}</span>
                      <span v-if="c.discount" class="rounded-full bg-nova-lime/20 text-nova-green text-[12px] font-bold px-2.5 py-0.5">{{ c.discount }}</span>
                    </div>
                    <div v-if="c.label" class="font-semibold text-fg-1 text-[14.5px] mt-2">{{ c.label }}</div>
                    <p v-if="c.description" class="text-[12.5px] text-fg-3 leading-snug m-0 mt-1">{{ c.description }}</p>
                    <button type="button" class="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-nova-teal hover:underline" @click.stop="copyCode(c.code)">
                      <NIcon name="copy" :size="13" /> {{ t.promotion.copyCode }}
                    </button>
                  </div>
                </div>
              </div>

              <div v-if="qrValue" class="mt-9 flex items-center gap-5">
                <NQrCode :value="qrValue" :size="120" />
                <div>
                  <NEyebrow>{{ t.promotion.scan }}</NEyebrow>
                  <p class="text-[13px] text-fg-3 mt-1.5 m-0 max-w-[240px]">{{ t.promotion.scanText }}</p>
                </div>
              </div>

              <div v-if="promo.conditions" class="mt-9 rounded-lg bg-nova-fog border border-line p-5">
                <div class="text-[11px] font-semibold tracking-wider uppercase text-fg-3 mb-2">{{ t.promotion.conditions }}</div>
                <p class="text-[13px] text-fg-2 leading-relaxed m-0 whitespace-pre-line">{{ promo.conditions }}</p>
              </div>
            </div>

            <!-- Right: order form -->
            <div class="bg-nova-surface border border-line rounded-xl shadow-nova-md p-6 tab:p-8 desk:sticky desk:top-24">
              <div v-if="sent" class="text-center py-8">
                <div class="w-16 h-16 rounded-full bg-nova-lime grid place-items-center mx-auto mb-5">
                  <NIcon name="check" :size="30" color="#042b16" :stroke-width="2.5" />
                </div>
                <h3 class="font-display text-[26px] font-semibold m-0 mb-2 text-fg-1">{{ t.promotion.orderedTitle }}</h3>
                <p class="text-[14.5px] text-fg-2 m-0 mb-1">{{ t.promotion.orderedCodeBefore }} <strong class="text-nova-teal font-mono">{{ selectedCode }}</strong> {{ t.promotion.orderedCodeAfter }}</p>
                <p class="text-[13px] text-fg-3 m-0">{{ t.promotion.orderedEmail }}</p>
              </div>
              <template v-else>
                <NEyebrow class="mb-1.5">{{ t.promotion.orderEyebrow }}</NEyebrow>
                <h3 class="font-display text-[24px] font-semibold m-0 mb-5 text-fg-1">{{ t.promotion.orderTitle }}</h3>

                <div v-if="codes.length">
                  <label class="block text-[11px] font-semibold tracking-wider uppercase text-fg-2 mb-2">{{ t.promotion.chosenOffer }}</label>
                  <select v-model="selectedCode" class="w-full box-border font-sans text-fg-1 bg-nova-paper border border-line-strong rounded-sm px-3.5 py-3 outline-none mb-4 focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)]">
                    <option v-for="c in codes" :key="c.code" :value="c.code">
                      {{ c.code }}{{ c.label ? ' · ' + c.label : '' }}
                    </option>
                  </select>
                </div>

                <div class="grid gap-4 grid-cols-1">
                  <NField v-model="name" :label="t.form.fullName" :placeholder="t.form.namePlaceholder" :error="errors.name" />
                  <NField v-model="email" type="email" :label="t.form.email" :placeholder="t.promotion.emailPlaceholder" :error="errors.email" />
                  <PhoneInput v-model="phone" :label="t.form.phone" :error="errors.phone" />
                  <div>
                    <label class="text-[11px] font-semibold tracking-wider uppercase text-fg-2">{{ t.promotion.message }}</label>
                    <textarea
                      v-model="message"
                      rows="3"
                      :placeholder="t.promotion.messagePlaceholder"
                      class="w-full box-border font-sans text-sm text-fg-1 bg-nova-paper border border-line-strong rounded-sm px-3.5 py-3 outline-none mt-2 resize-y focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)] focus:bg-nova-surface"
                    />
                  </div>
                </div>
                <NButton variant="accent" size="lg" icon="arrow-right" block class="mt-5" :disabled="sending" @click="submit">
                  {{ sending ? t.common.sending : t.promotion.submit }}
                </NButton>
                <p v-if="sendError" class="text-err text-[13px] mt-3 mb-0">{{ sendError }}</p>
                <p class="text-[11.5px] text-fg-3 mt-3 m-0 leading-snug">{{ t.promotion.transmittedTo }}<template v-if="promo.merchant_name">{{ t.promotion.andMerchant(promo.merchant_name) }}</template>.</p>
              </template>
            </div>
          </div>
        </NContainer>
      </section>

      <CtaBand />
    </template>
  </div>
</template>
