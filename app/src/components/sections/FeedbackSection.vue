<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import type { NewFeedback, PublicFeedback } from '@/lib/api'
import {
  FEEDBACK_EMAIL_MAX_LENGTH,
  FEEDBACK_MESSAGE_LENGTH,
  FEEDBACK_NAME_LENGTH,
  FEEDBACK_TOPICS,
  invalidFeedbackFields,
  loadPublishedFeedback,
  submitFeedback,
  wantsReply,
  type FeedbackField,
  type FeedbackTopic,
} from '@/lib/feedback'
import { track } from '@/lib/analytics'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NField from '@/components/base/NField.vue'
import NIcon from '@/components/base/NIcon.vue'
import PhoneInput from '@/components/base/PhoneInput.vue'
import { localeTag, useI18n } from '@/i18n'

// « Donnez-nous votre avis » : a visitor tells Nova what to improve on the site
// or in the services. The message is emailed to contact@novagraphikvisu.com and
// saved for /espace-nova/retours; once the admin publishes it, it shows below the
// form, with the visitor's name or anonymously, as they chose. E-mail and phone
// are never published: they are only there to answer.
const { t, locale } = useI18n()
const f = computed(() => t.value.feedback)

const TOPIC_ICONS: Record<FeedbackTopic, string> = { site: 'monitor', services: 'briefcase', other: 'lightbulb' }
const PUBLISHED_PAGE = 6

const feedback = reactive<NewFeedback>(emptyFeedback())
// Bots fill every field they find; people never see this one.
const trap = ref('')
const invalidFields = ref<FeedbackField[]>([])
const status = ref<'editing' | 'sending' | 'sent' | 'failed'>('editing')
const sentAs = ref({ named: false, replying: false, publishable: true })

const published = ref<PublicFeedback[]>([])
const shownCount = ref(PUBLISHED_PAGE)
const shownPublished = computed(() => published.value.slice(0, shownCount.value))
const monthYear = computed(() => new Intl.DateTimeFormat(localeTag(locale.value), { month: 'long', year: 'numeric' }))

const publishChoices = computed(() => [
  { value: true, icon: 'user', ...f.value.publishNamed },
  { value: false, icon: 'eye-off', ...f.value.publishAnonymous },
])
const chosenPublication = computed(() => (feedback.show_name ? f.value.publishNamed : f.value.publishAnonymous))

// Name, e-mail and phone fold away behind « Ajouter mes coordonnées », so the
// form stays short. They unfold on their own when the name becomes required
// (publishing with it) or when one of them needs fixing.
const contactOpen = ref(false)
watch(
  () => feedback.show_name,
  (named) => {
    if (named) contactOpen.value = true
  },
)

const errorOf = (field: FeedbackField) => (invalidFields.value.includes(field) ? f.value.errors[field] : undefined)

function emptyFeedback(): NewFeedback {
  return { topic: 'site', message: '', name: '', email: '', phone: '', show_name: false }
}

onMounted(async () => {
  try {
    published.value = await loadPublishedFeedback()
  } catch {
    // Nothing published to show (or the table is not there yet): the form still works.
  }
})

// Once the visitor has tried to send, each message clears as soon as its field is right.
watch(feedback, () => {
  if (invalidFields.value.length) invalidFields.value = invalidFeedbackFields(feedback)
})

async function send() {
  invalidFields.value = invalidFeedbackFields(feedback)
  if (invalidFields.value.some((field) => field !== 'message')) contactOpen.value = true
  if (invalidFields.value.length) return
  sentAs.value = { named: feedback.show_name, replying: wantsReply(feedback), publishable: true }
  if (trap.value) {
    status.value = 'sent'
    return
  }
  status.value = 'sending'
  try {
    const { saved } = await submitFeedback(feedback)
    // Without the database the email still reaches Nova, but nothing can be published.
    sentAs.value.publishable = saved
    status.value = 'sent'
    track('feedback_submitted', { topic: feedback.topic, named: feedback.show_name, wants_reply: sentAs.value.replying })
  } catch {
    status.value = 'failed'
  }
}

function startOver() {
  Object.assign(feedback, emptyFeedback())
  invalidFields.value = []
  contactOpen.value = false
  status.value = 'editing'
}
</script>

<template>
  <section class="py-16 tab:py-24 bg-nova-paper" aria-labelledby="feedback-title">
    <NContainer>
      <div class="grid items-start gap-10 desk:gap-16 desk:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div v-reveal class="desk:pt-8 desk:sticky desk:top-[calc(var(--nav-h)+24px)]">
          <NEyebrow class="mb-3.5">{{ f.eyebrow }}</NEyebrow>
          <h2 id="feedback-title" class="font-display font-semibold text-[clamp(30px,4vw,46px)] leading-[1.08] tracking-tight text-fg-1 m-0">
            {{ f.title }}
          </h2>
          <p class="text-[17px] leading-relaxed text-fg-2 mt-4 mb-0 max-w-[520px]">{{ f.intro }}</p>
          <ul class="list-none p-0 m-0 mt-9 flex flex-col gap-5">
            <li v-for="point in f.points" :key="point.title" class="flex items-start gap-4">
              <span class="grid place-items-center w-11 h-11 rounded-md bg-nova-fog text-nova-teal shrink-0">
                <NIcon :name="point.icon" :size="20" />
              </span>
              <div>
                <div class="font-semibold text-[15px] text-fg-1">{{ point.title }}</div>
                <div class="text-[14px] text-fg-3 leading-relaxed mt-0.5">{{ point.text }}</div>
              </div>
            </li>
          </ul>
        </div>

        <div v-reveal="120" class="bg-nova-surface border border-line rounded-xl p-6 tab:p-8 shadow-nova-md">
          <div v-if="status === 'sent'" class="feedback__thanks text-center py-8" role="status">
            <span class="inline-grid place-items-center w-16 h-16 rounded-full bg-nova-lime text-[#042b16] mb-5">
              <NIcon name="check" :size="30" :stroke-width="2.5" />
            </span>
            <h3 class="font-display font-semibold text-[26px] text-fg-1 m-0">{{ f.thanksTitle }}</h3>
            <p class="text-fg-2 text-[15px] leading-relaxed mt-3 mb-7 max-w-[420px] mx-auto">
              {{ f.thanksText(sentAs) }}
            </p>
            <NButton variant="ghost" icon="refresh-cw" @click="startOver">{{ f.sendAnother }}</NButton>
          </div>

          <form v-else novalidate class="flex flex-col gap-6" @submit.prevent="send">
            <fieldset class="border-0 p-0 m-0">
              <legend class="text-[11px] font-semibold tracking-wider uppercase text-fg-2 p-0">{{ f.topic }}</legend>
              <div class="flex flex-wrap gap-2 mt-2.5">
                <label
                  v-for="topic in FEEDBACK_TOPICS"
                  :key="topic"
                  class="feedback__choice inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13.5px] font-semibold cursor-pointer transition-[border-color,background,color] duration-nova"
                  :class="
                    feedback.topic === topic
                      ? 'bg-nova-navy text-white border-nova-navy'
                      : 'bg-nova-paper text-fg-2 border-line-strong hover:border-nova-navy'
                  "
                >
                  <input v-model="feedback.topic" type="radio" name="feedback-topic" :value="topic" class="sr-only" />
                  <NIcon :name="TOPIC_ICONS[topic]" :size="16" />
                  {{ f.topics[topic] }}
                </label>
              </div>
            </fieldset>

            <div>
              <label for="feedback-message" class="text-[11px] font-semibold tracking-wider uppercase text-fg-2">{{ f.message }}</label>
              <textarea
                id="feedback-message"
                v-model="feedback.message"
                rows="4"
                :maxlength="FEEDBACK_MESSAGE_LENGTH.max"
                :placeholder="f.messagePlaceholder"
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
                <span class="text-fg-3 tabular-nums">{{ feedback.message.length }} / {{ FEEDBACK_MESSAGE_LENGTH.max }}</span>
              </div>
            </div>

            <fieldset class="border-0 p-0 m-0">
              <legend class="text-[11px] font-semibold tracking-wider uppercase text-fg-2 p-0">{{ f.publication }}</legend>
              <div class="grid grid-cols-2 gap-1 mt-2.5 p-1 rounded-full bg-nova-fog border border-line">
                <label
                  v-for="choice in publishChoices"
                  :key="String(choice.value)"
                  class="feedback__choice inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-[13.5px] font-semibold cursor-pointer whitespace-nowrap transition-[background,color,box-shadow] duration-nova"
                  :class="feedback.show_name === choice.value ? 'bg-nova-navy text-white shadow-nova-xs' : 'text-fg-2 hover:text-fg-1'"
                >
                  <input v-model="feedback.show_name" type="radio" name="feedback-publication" :value="choice.value" class="sr-only" />
                  <NIcon :name="choice.icon" :size="15" />
                  {{ choice.title }}
                </label>
              </div>
              <p class="text-[12.5px] text-fg-3 mt-2 mb-0">{{ chosenPublication.text }}</p>
            </fieldset>

            <div class="border-t border-line pt-4">
              <button
                type="button"
                class="feedback__toggle w-full flex items-center justify-between gap-3 bg-transparent border-0 p-0 cursor-pointer text-left"
                :aria-expanded="contactOpen"
                aria-controls="feedback-contact"
                @click="contactOpen = !contactOpen"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="grid place-items-center w-9 h-9 rounded-full bg-nova-fog text-nova-teal shrink-0">
                    <NIcon name="plus" :size="17" class="transition-transform duration-nova" :class="{ 'rotate-45': contactOpen }" />
                  </span>
                  <span class="min-w-0">
                    <span class="block font-semibold text-[14.5px] text-fg-1">{{ f.contactToggle }}</span>
                    <span class="block text-[12.5px] text-fg-3">{{ feedback.show_name ? f.contactRequired : f.contactOptional }}</span>
                  </span>
                </span>
                <NIcon name="chevron-down" :size="18" class="text-fg-3 shrink-0 transition-transform duration-nova" :class="{ 'rotate-180': contactOpen }" />
              </button>

              <div id="feedback-contact" class="feedback__collapse" :class="{ 'is-open': contactOpen }" :inert="!contactOpen || undefined">
                <div class="min-h-0 overflow-hidden">
                  <fieldset class="border-0 p-0 m-0 pt-4">
                    <legend class="sr-only">{{ f.contactToggle }}</legend>
                    <p class="text-[13px] text-fg-3 mt-0 mb-4">{{ f.contactHint }}</p>
                    <div class="grid gap-4 tab:grid-cols-2">
                      <NField
                        v-model="feedback.name"
                        :label="f.name"
                        :placeholder="f.namePlaceholder"
                        :maxlength="FEEDBACK_NAME_LENGTH.max"
                        autocomplete="name"
                        :error="errorOf('name')"
                      />
                      <NField
                        v-model="feedback.email"
                        type="email"
                        :label="f.email"
                        :placeholder="f.emailPlaceholder"
                        :maxlength="FEEDBACK_EMAIL_MAX_LENGTH"
                        autocomplete="email"
                        :error="errorOf('email')"
                      />
                    </div>
                    <PhoneInput v-model="feedback.phone" :label="f.phone" class="mt-4" />
                  </fieldset>
                </div>
              </div>
            </div>

            <input v-model="trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="feedback__trap" />

            <p v-if="status === 'failed'" class="text-err text-[13px] m-0" role="alert">{{ f.errors.send }}</p>
            <NButton type="submit" variant="accent" size="lg" icon="arrow-right" block :disabled="status === 'sending'">
              {{ status === 'sending' ? t.common.sending : f.submit }}
            </NButton>
          </form>
        </div>
      </div>

      <div v-if="published.length" class="mt-16 tab:mt-20">
        <h3 class="font-display font-semibold text-[clamp(24px,3vw,32px)] text-fg-1 text-center m-0">{{ f.publishedTitle }}</h3>
        <div class="grid gap-5 mt-8 tab:grid-cols-2 desk:grid-cols-3 items-start">
          <figure
            v-for="(item, i) in shownPublished"
            :key="item.id"
            v-reveal="(i % 3) * 80"
            class="m-0 bg-nova-surface border border-line rounded-lg p-6 shadow-nova-xs flex flex-col gap-4"
          >
            <span class="inline-flex items-center gap-1.5 self-start rounded-full bg-nova-fog text-nova-teal text-[11.5px] font-semibold px-2.5 py-1">
              <NIcon :name="TOPIC_ICONS[item.topic]" :size="13" /> {{ f.topics[item.topic] }}
            </span>
            <blockquote class="m-0 text-[15px] leading-relaxed text-fg-1 whitespace-pre-line">{{ item.message }}</blockquote>
            <figcaption class="flex items-center justify-between gap-3 border-t border-line pt-3.5 text-[13px]">
              <span class="font-semibold" :class="item.public_name ? 'text-fg-1' : 'text-fg-3'">{{ item.public_name || f.anonymous }}</span>
              <span class="text-fg-3 shrink-0">{{ monthYear.format(new Date(item.created_at)) }}</span>
            </figcaption>
          </figure>
        </div>
        <div v-if="published.length > shownCount" class="text-center mt-8">
          <NButton variant="ghost" icon="chevron-down" @click="shownCount += PUBLISHED_PAGE">{{ f.showMore }}</NButton>
        </div>
      </div>
    </NContainer>
  </section>
</template>

<style scoped>
.feedback__choice:has(:focus-visible) {
  outline: 2px solid var(--color-nova-lime);
  outline-offset: 2px;
}

.feedback__thanks > span {
  animation: thanks-pop 600ms var(--ease-nova-out);
}
@keyframes thanks-pop {
  from {
    transform: scale(0.4);
    opacity: 0;
  }
}

/* Unfolds to its natural height: the row grows from 0fr to 1fr. */
.feedback__collapse {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 320ms var(--ease-nova-out);
}
.feedback__collapse.is-open {
  grid-template-rows: 1fr;
}
.feedback__toggle:focus-visible {
  outline: 2px solid var(--color-nova-lime);
  outline-offset: 4px;
  border-radius: 8px;
}

.feedback__trap {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .feedback__thanks > span {
    animation: none;
  }
  .feedback__collapse {
    transition: none;
  }
}
</style>
