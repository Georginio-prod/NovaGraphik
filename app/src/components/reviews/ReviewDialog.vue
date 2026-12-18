<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { NewReview } from '@/lib/api'
import { invalidReviewFields, submitReview, MAX_RATING, MESSAGE_LENGTH, ROLE_MAX_LENGTH, NAME_LENGTH, type ReviewField } from '@/lib/reviews'
import { track } from '@/lib/analytics'
import NButton from '@/components/base/NButton.vue'
import NField from '@/components/base/NField.vue'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

// The visitor's review form, in a modal dialog. A sent review waits in
// /espace-nova/avis until the admin publishes it.
const isOpen = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const STARS = Array.from({ length: MAX_RATING }, (_, index) => index + 1)

const dialog = ref<HTMLDialogElement | null>(null)
const review = reactive<NewReview>(emptyReview())
// Bots fill every field they find; people never see this one.
const trap = ref('')
const hoveredRating = ref(0)
const invalidFields = ref<ReviewField[]>([])
const status = ref<'editing' | 'sending' | 'sent' | 'failed'>('editing')

const shownRating = computed(() => hoveredRating.value || review.rating)
const ratingWord = computed(() => t.value.reviews.form.ratingWords[shownRating.value - 1] ?? '')
const errorOf = (field: ReviewField) => (invalidFields.value.includes(field) ? t.value.reviews.form.errors[field] : undefined)

function emptyReview(): NewReview {
  return { author_name: '', author_role: '', rating: 0, message: '' }
}

watch(isOpen, (open) => (open ? dialog.value?.showModal() : dialog.value?.close()))

// Once the visitor has tried to send, each message clears as soon as its field is right.
watch(review, () => {
  if (invalidFields.value.length) invalidFields.value = invalidReviewFields(review)
})

function onClosed() {
  isOpen.value = false
  if (status.value === 'sent') startOver()
}

function startOver() {
  Object.assign(review, emptyReview())
  invalidFields.value = []
  status.value = 'editing'
}

async function send() {
  invalidFields.value = invalidReviewFields(review)
  if (invalidFields.value.length) return
  if (trap.value) {
    status.value = 'sent'
    return
  }
  status.value = 'sending'
  try {
    await submitReview(review)
    status.value = 'sent'
    track('review_submitted', { rating: review.rating })
  } catch {
    status.value = 'failed'
  }
}

/** A click on the dimmed backdrop (outside the panel) closes the dialog. */
function closeOnBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) isOpen.value = false
}
</script>

<template>
  <dialog
    ref="dialog"
    class="review-dialog m-auto w-[min(560px,calc(100vw-24px))] max-h-[calc(100dvh-24px)] p-0 border-0 rounded-xl bg-nova-surface text-fg-1 shadow-nova-lg overflow-y-auto"
    aria-labelledby="review-dialog-title"
    @close="onClosed"
    @click="closeOnBackdrop"
  >
    <div class="relative p-6 tab:p-8">
      <button
        type="button"
        class="absolute top-4 right-4 grid place-items-center w-9 h-9 rounded-full border-0 bg-nova-fog text-fg-2 cursor-pointer hover:text-fg-1"
        :aria-label="t.common.close"
        @click="isOpen = false"
      >
        <NIcon name="x" :size="17" />
      </button>

      <div v-if="status === 'sent'" class="review-dialog__thanks text-center py-6">
        <span class="inline-grid place-items-center w-16 h-16 rounded-full bg-nova-lime text-[#042b16] mb-5">
          <NIcon name="check" :size="30" :stroke-width="2.5" />
        </span>
        <h2 id="review-dialog-title" class="font-display font-semibold text-[26px] m-0">{{ t.reviews.form.thanksTitle }}</h2>
        <p class="text-fg-2 text-[15px] leading-relaxed mt-3 mb-7">{{ t.reviews.form.thanksText }}</p>
        <NButton variant="primary" @click="isOpen = false">{{ t.common.close }}</NButton>
      </div>

      <form v-else novalidate class="flex flex-col gap-5" @submit.prevent="send">
        <div class="pr-10">
          <h2 id="review-dialog-title" class="font-display font-semibold text-[26px] m-0">{{ t.reviews.form.title }}</h2>
          <p class="text-fg-3 text-[14px] leading-relaxed mt-2 mb-0">{{ t.reviews.form.intro }}</p>
        </div>

        <fieldset class="border-0 p-0 m-0">
          <legend class="text-[11px] font-semibold tracking-wider uppercase text-fg-2 p-0">{{ t.reviews.form.rating }}</legend>
          <div class="flex items-center gap-4 mt-2" @mouseleave="hoveredRating = 0">
            <div class="flex gap-1">
              <label
                v-for="star in STARS"
                :key="star"
                class="review-star cursor-pointer"
                :class="{ 'is-lit': star <= shownRating }"
                @mouseenter="hoveredRating = star"
              >
                <input v-model="review.rating" type="radio" name="review-rating" :value="star" class="sr-only" />
                <NIcon name="star" :size="32" :stroke-width="1.5" />
                <span class="sr-only">{{ t.reviews.starsLabel(star) }}</span>
              </label>
            </div>
            <span class="font-display font-semibold text-[15px] text-nova-teal" aria-hidden="true">{{ ratingWord }}</span>
          </div>
          <p v-if="errorOf('rating')" class="text-err text-[12px] mt-1.5 mb-0">{{ errorOf('rating') }}</p>
        </fieldset>

        <div class="grid gap-4 tab:grid-cols-2">
          <NField
            v-model="review.author_name"
            :label="t.reviews.form.name"
            :placeholder="t.reviews.form.namePlaceholder"
            :maxlength="NAME_LENGTH.max"
            autocomplete="name"
            :error="errorOf('author_name')"
          />
          <NField
            v-model="review.author_role"
            :label="t.reviews.form.role"
            :placeholder="t.reviews.form.rolePlaceholder"
            :maxlength="ROLE_MAX_LENGTH"
            autocomplete="organization-title"
          />
        </div>

        <div>
          <label for="review-message" class="text-[11px] font-semibold tracking-wider uppercase text-fg-2">{{ t.reviews.form.message }}</label>
          <textarea
            id="review-message"
            v-model="review.message"
            rows="5"
            :maxlength="MESSAGE_LENGTH.max"
            :placeholder="t.reviews.form.messagePlaceholder"
            :aria-invalid="errorOf('message') ? true : undefined"
            class="w-full box-border font-sans text-sm text-fg-1 bg-nova-paper border rounded-sm px-3.5 py-3 mt-2 outline-none resize-y transition-[border-color,box-shadow,background] duration-nova focus:bg-nova-surface"
            :class="
              errorOf('message')
                ? 'border-err focus:border-err focus:shadow-[0_0_0_3px_rgba(192,57,43,0.15)]'
                : 'border-line-strong focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)]'
            "
          />
          <div class="flex justify-between gap-3 mt-1.5 text-[12px]">
            <span class="text-err">{{ errorOf('message') }}</span>
            <span class="text-fg-3 tabular-nums">{{ review.message.length }} / {{ MESSAGE_LENGTH.max }}</span>
          </div>
        </div>

        <input v-model="trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="review-dialog__trap" />

        <p v-if="status === 'failed'" class="text-err text-[13px] m-0">{{ t.reviews.form.errors.send }}</p>
        <NButton type="submit" variant="accent" size="lg" icon="arrow-right" block :disabled="status === 'sending'">
          {{ status === 'sending' ? t.common.sending : t.reviews.form.submit }}
        </NButton>
      </form>
    </div>
  </dialog>
</template>

<style scoped>
.review-dialog::backdrop {
  background: rgb(2 44 61 / 0.6);
  backdrop-filter: blur(6px);
}
.review-dialog[open] {
  animation: dialog-in var(--duration-nova-slow) var(--ease-nova-out);
}
.review-dialog[open]::backdrop {
  animation: backdrop-in var(--duration-nova-slow) var(--ease-nova);
}
@keyframes dialog-in {
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.97);
  }
}
@keyframes backdrop-in {
  from {
    opacity: 0;
  }
}

.review-star {
  color: var(--color-line-strong);
  transition:
    color var(--duration-nova) var(--ease-nova),
    transform var(--duration-nova) var(--ease-nova-out);
}
.review-star.is-lit {
  color: var(--color-warn);
}
.review-star.is-lit :deep(svg) {
  fill: currentColor;
}
.review-star:hover {
  transform: scale(1.15);
}
.review-star:has(:focus-visible) {
  outline: 2px solid var(--color-nova-lime);
  outline-offset: 2px;
  border-radius: 4px;
}

.review-dialog__thanks > span {
  animation: thanks-pop 600ms var(--ease-nova-out);
}
@keyframes thanks-pop {
  from {
    transform: scale(0.4);
    opacity: 0;
  }
}

.review-dialog__trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .review-dialog[open],
  .review-dialog[open]::backdrop,
  .review-dialog__thanks > span {
    animation: none;
  }
}
</style>
