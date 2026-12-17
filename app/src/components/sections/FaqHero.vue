<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, watch } from 'vue'
import type { FaqItem } from '@/lib/api'
import { prefersReducedMotion } from '@/lib/gsap'
import { wrapIndex } from '@/lib/hero'
import { leadSentence } from '@/lib/pageHeroes'
import LogoCompass from '@/components/base/LogoCompass.vue'
import NButton from '@/components/base/NButton.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "La question qui s'écrit": a chat window types the real questions of the FAQ one
// by one, Nova thinks for a beat, then answers with the opening of the real answer.
// Giant outlined question marks drift behind it.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  questions: Pick<FaqItem, 'id' | 'question' | 'answer'>[]
}>()

const MAX_EXCHANGES = 5
const ANSWER_MAX_LENGTH = 150
const TYPING_DELAY_MS = 38
const THINKING_MS = 1300
const READING_MS = 4200

type ChatPhase = 'typing' | 'thinking' | 'answered'

const { t } = useI18n()
const exchanges = computed(() =>
  props.questions.slice(0, MAX_EXCHANGES).map(({ id, question, answer }) => ({
    id,
    question,
    answer: leadSentence(answer, ANSWER_MAX_LENGTH),
  })),
)

const chat = reactive({ index: 0, typedQuestion: '', phase: 'typing' as ChatPhase })
const currentExchange = computed(() => exchanges.value[chat.index])

let isPlaying = false
let isUnmounted = false
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

async function playExchange(question: string) {
  chat.phase = 'typing'
  chat.typedQuestion = ''
  for (const character of question) {
    if (isUnmounted) return
    chat.typedQuestion += character
    await pause(TYPING_DELAY_MS)
  }
  chat.phase = 'thinking'
  await pause(THINKING_MS)
  chat.phase = 'answered'
  await pause(READING_MS)
}

async function playConversation() {
  isPlaying = true
  while (!isUnmounted && exchanges.value.length) {
    chat.index = wrapIndex(chat.index, exchanges.value.length)
    await playExchange(exchanges.value[chat.index].question)
    chat.index = wrapIndex(chat.index + 1, exchanges.value.length)
  }
  isPlaying = false
}

function showFirstExchange() {
  chat.index = 0
  chat.typedQuestion = exchanges.value[0]?.question ?? ''
  chat.phase = 'answered'
}

// The questions load after the page: the conversation starts once they are in.
watch(
  () => exchanges.value.length,
  (count) => {
    if (!count) return
    if (prefersReducedMotion) showFirstExchange()
    else if (!isPlaying) void playConversation()
  },
  { immediate: true },
)
onBeforeUnmount(() => (isUnmounted = true))
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="sarcelle">
    <template #backdrop>
      <span class="faq-hero__mark faq-hero__mark--large font-display">?</span>
      <span class="faq-hero__mark faq-hero__mark--small font-display">?</span>
      <div class="absolute right-[8%] top-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full bg-nova-navy/45 blur-[120px]" />
    </template>

    <template #actions>
      <NButton variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full">{{ t.faq.askUs }}</NButton>
    </template>

    <div
      v-if="currentExchange"
      aria-hidden="true"
      class="mx-auto w-full max-w-[460px] rounded-xl border border-white/15 bg-nova-navy-900/45 backdrop-blur-md shadow-[0_40px_80px_rgba(0,0,0,0.3)] overflow-hidden"
    >
      <div class="flex items-center gap-3 px-5 py-4 border-b border-white/10">
        <span class="w-10 h-10 rounded-full bg-nova-navy-900 grid place-items-center">
          <LogoCompass class="w-8 h-8 text-white" />
        </span>
        <span class="flex flex-col leading-tight">
          <span class="font-semibold text-[15px] text-white">{{ t.faq.chatName }}</span>
          <span class="inline-flex items-center gap-1.5 text-[12px] text-fg-on-dark-2">
            <span class="faq-chat__online w-2 h-2 rounded-full bg-nova-lime" />{{ t.faq.chatStatus }}
          </span>
        </span>
      </div>

      <div class="px-5 py-6 min-h-[280px] flex flex-col justify-end gap-3">
        <div
          class="self-end max-w-[86%] rounded-2xl rounded-br-sm bg-nova-lime text-[#042b16] px-4 py-3 text-[15px] leading-snug font-medium"
        >
          {{ chat.typedQuestion }}<span v-if="chat.phase === 'typing'" class="faq-chat__caret" />
        </div>

        <Transition name="faq-bubble" mode="out-in">
          <div v-if="chat.phase === 'thinking'" key="thinking" class="self-start rounded-2xl rounded-bl-sm bg-white/12 px-4 py-3.5 flex gap-1.5">
            <span v-for="dot in 3" :key="dot" class="faq-chat__dot w-2 h-2 rounded-full bg-white/70" :style="{ animationDelay: `${dot * 140}ms` }" />
          </div>
          <div
            v-else-if="chat.phase === 'answered'"
            :key="currentExchange.id"
            class="self-start max-w-[90%] rounded-2xl rounded-bl-sm bg-white text-nova-navy-900 px-4 py-3 text-[15px] leading-relaxed"
          >
            {{ currentExchange.answer }}
          </div>
        </Transition>
      </div>
    </div>
  </PageHero>
</template>

<style scoped>
.faq-hero__mark {
  position: absolute;
  line-height: 0.8;
  font-weight: 600;
  color: transparent;
  -webkit-text-stroke: 1.5px rgba(255, 255, 255, 0.16);
}
.faq-hero__mark--large {
  right: -2%;
  top: 6%;
  font-size: min(115vh, 880px);
  animation: faq-drift 11s ease-in-out infinite;
}
.faq-hero__mark--small {
  left: 2%;
  bottom: -4%;
  font-size: 280px;
  rotate: -14deg;
  animation: faq-drift 8s ease-in-out infinite reverse;
}

.faq-chat__online {
  animation: faq-online 2s infinite;
}
.faq-chat__caret {
  display: inline-block;
  width: 2px;
  height: 1.05em;
  margin-left: 2px;
  vertical-align: text-bottom;
  background: currentColor;
  animation: faq-caret 0.9s steps(1) infinite;
}
.faq-chat__dot {
  animation: faq-dot 1s ease-in-out infinite;
}

.faq-bubble-enter-active,
.faq-bubble-leave-active {
  transition:
    opacity 260ms var(--ease-nova),
    transform 260ms var(--ease-nova);
}
.faq-bubble-enter-from,
.faq-bubble-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@keyframes faq-drift {
  0%,
  100% {
    translate: 0 0;
  }
  50% {
    translate: 0 -22px;
  }
}
@keyframes faq-online {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(12, 242, 93, 0.6);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(12, 242, 93, 0);
  }
}
@keyframes faq-caret {
  50% {
    opacity: 0;
  }
}
@keyframes faq-dot {
  0%,
  100% {
    transform: translateY(0);
    opacity: 0.5;
  }
  50% {
    transform: translateY(-4px);
    opacity: 1;
  }
}
</style>
