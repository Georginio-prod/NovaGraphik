<script setup lang="ts">
import { computed } from 'vue'
import { useNow } from '@vueuse/core'
import { clockParts } from '@/lib/pageHeroes'
import { telHref, useContacts } from '@/composables/useContacts'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "À votre écoute": our mascot holds out an open paw, a headset with a chat
// bubble floating above it in a glow, and little support cards drift around
// (our team with the live Lomé time, a "how can we help?" bubble, a thumbs-up,
// five stars, the 24 h reply, a rising chart).
defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  /** In-page anchor of the quote request form. */
  formAnchor: string
}>()

const STUDIO_TIME_ZONE = 'Africa/Lome'
const CLOCK_REFRESH_MS = 10_000
const STAR_COUNT = 5
/** Heights of the little chart's bars, in % of the chart. */
const CHART_BARS = [34, 52, 44, 70, 88]

const MASCOT = { small: '/assets/contact/mascotte-contact-620.webp', large: '/assets/contact/mascotte-contact-980.webp' }

const { t } = useI18n()
const { phone } = useContacts()

const now = useNow({ interval: CLOCK_REFRESH_MS })
const studioClock = computed(() => clockParts(now.value, STUDIO_TIME_ZONE))
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="encre">
    <template #backdrop>
      <div class="absolute -left-32 bottom-[-20%] w-[520px] h-[520px] rounded-full bg-nova-teal/25 blur-[120px]" />
      <img src="/assets/compass-mark-white.png" alt="" class="absolute -left-24 -top-24 w-80 opacity-[0.05]" />
    </template>

    <template #actions>
      <NButton variant="accent" size="lg" icon="chevron-down" :to="formAnchor" class="!rounded-full">{{ t.common.requestQuote }}</NButton>
      <NButton variant="ghostDark" size="lg" icon="phone" :href="telHref(phone)" class="!rounded-full">{{ t.contact.callUs }}</NButton>
    </template>

    <div class="contact-stage relative mx-auto w-full max-w-[560px] aspect-[1/1.02]">
      <div aria-hidden="true" class="contact-stage__halo absolute rounded-full" />

      <img
        class="contact-stage__mascot absolute bottom-0 h-[93%] w-auto select-none"
        :src="MASCOT.large"
        :srcset="`${MASCOT.small} 500w, ${MASCOT.large} 790w`"
        sizes="(min-width: 1040px) 440px, 80vw"
        width="790"
        height="980"
        alt=""
        decoding="async"
        draggable="false"
      />

      <!-- Light rising from the open paw, the headset floating in it. -->
      <div aria-hidden="true" class="contact-stage__glow absolute rounded-full" />
      <div aria-hidden="true" class="contact-headset absolute">
        <svg viewBox="0 0 200 190" class="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="contact-band" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#3a4148" />
              <stop offset="1" stop-color="#0d1114" />
            </linearGradient>
            <linearGradient id="contact-cup" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#3b434a" />
              <stop offset="0.55" stop-color="#15191d" />
              <stop offset="1" stop-color="#050708" />
            </linearGradient>
            <linearGradient id="contact-bubble" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#0cf25d" />
              <stop offset="1" stop-color="#02735e" />
            </linearGradient>
          </defs>
          <!-- Headband, with a thin highlight along its top. -->
          <path d="M33 114 C33 52 64 22 100 22 C136 22 167 52 167 114" fill="none" stroke="url(#contact-band)" stroke-width="14" stroke-linecap="round" />
          <path d="M40 92 C44 50 70 30 100 30 C130 30 156 50 160 92" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2" stroke-linecap="round" />
          <!-- Earcups: shell, silver ring and cushion. -->
          <rect x="27" y="86" width="12" height="16" rx="4" fill="#9aa4aa" />
          <rect x="161" y="86" width="12" height="16" rx="4" fill="#9aa4aa" />
          <rect x="14" y="98" width="38" height="62" rx="17" fill="url(#contact-cup)" />
          <rect x="148" y="98" width="38" height="62" rx="17" fill="url(#contact-cup)" />
          <rect x="45" y="103" width="13" height="52" rx="6.5" fill="#22282d" />
          <rect x="142" y="103" width="13" height="52" rx="6.5" fill="#22282d" />
          <path d="M22 110 Q24 102 32 101" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5" stroke-linecap="round" />
          <path d="M156 110 Q158 102 166 101" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5" stroke-linecap="round" />
          <!-- Microphone boom from the right cup. -->
          <path d="M166 152 C166 172 146 180 124 178" fill="none" stroke="#1b2024" stroke-width="5" stroke-linecap="round" />
          <ellipse cx="116" cy="178" rx="11" ry="7.5" fill="#2a3036" />
          <ellipse cx="113" cy="175.5" rx="4" ry="2" fill="rgba(255,255,255,0.25)" />
          <!-- Chat bubble between the cups, typing. -->
          <path d="M84 62 H126 A20 20 0 0 1 146 82 V100 A20 20 0 0 1 126 120 H98 L82 136 L84 120 A20 20 0 0 1 64 100 V82 A20 20 0 0 1 84 62 Z" fill="url(#contact-bubble)" />
          <path d="M80 70 Q90 64 104 64" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-linecap="round" />
          <circle class="contact-headset__dot" cx="88" cy="91" r="6" fill="#fff" />
          <circle class="contact-headset__dot" cx="105" cy="91" r="6" fill="#fff" />
          <circle class="contact-headset__dot" cx="122" cy="91" r="6" fill="#fff" />
        </svg>
      </div>

      <!-- Our team, with the studio's live time. -->
      <div class="contact-card contact-card--team" style="--float-delay: -1.2s">
        <span class="relative grid place-items-center w-9 h-9 rounded-full bg-nova-teal shrink-0">
          <NIcon name="user" :size="17" color="#fff" />
          <span class="absolute -right-0.5 -bottom-0.5 w-3 h-3 rounded-full bg-nova-lime ring-2 ring-white" />
        </span>
        <span class="flex flex-col leading-tight text-left">
          <span class="text-[13px] font-semibold text-nova-ink">{{ t.contact.heroTeam }}</span>
          <span class="text-[12px] text-fg-2 whitespace-nowrap">
            {{ t.contact.localTime }}
            <span class="font-semibold text-nova-teal tabular-nums">{{ studioClock.hours }}<span class="contact-card__colon">:</span>{{ studioClock.minutes }}</span>
          </span>
        </span>
      </div>

      <div class="contact-card contact-card--help" style="--float-delay: -3.4s">{{ t.contact.heroHelp }}</div>

      <div aria-hidden="true" class="contact-card contact-card--thumb" style="--float-delay: -2.2s">
        <NIcon name="thumbs-up" :size="22" color="#fff" />
      </div>

      <div class="contact-card contact-card--stars" style="--float-delay: -0.6s">
        <span class="sr-only">5/5</span>
        <span aria-hidden="true" class="flex gap-0.5">
          <svg v-for="star in STAR_COUNT" :key="star" viewBox="0 0 24 24" class="w-4 h-4 tab:w-[18px] tab:h-[18px]">
            <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="#0cf25d" stroke="#02735e" stroke-width="1.2" stroke-linejoin="round" />
          </svg>
        </span>
      </div>

      <div class="contact-card contact-card--reply" style="--float-delay: -4.1s">
        <svg aria-hidden="true" viewBox="0 0 36 36" class="w-9 h-9 -rotate-90 shrink-0">
          <circle cx="18" cy="18" r="14" fill="none" stroke="#e3ecea" stroke-width="5" />
          <circle cx="18" cy="18" r="14" fill="none" stroke="#02735e" stroke-width="5" stroke-dasharray="66 88" stroke-linecap="round" />
        </svg>
        <span class="flex flex-col leading-tight text-left">
          <span class="text-[15px] font-bold text-nova-ink">24 h</span>
          <span class="text-[11px] text-fg-2 whitespace-nowrap">{{ t.contact.heroReply }} {{ t.contact.heroReplyDelay }}</span>
        </span>
      </div>

      <div aria-hidden="true" class="contact-card contact-card--chart" style="--float-delay: -2.8s">
        <span
          v-for="(height, index) in CHART_BARS"
          :key="index"
          class="w-[7px] rounded-t-[2px]"
          :class="index === CHART_BARS.length - 1 ? 'bg-nova-lime' : 'bg-nova-teal'"
          :style="{ height: `${height}%` }"
        />
      </div>
    </div>
  </PageHero>
</template>

<style scoped>
/* A soft disc of light behind the mascot. */
.contact-stage__halo {
  left: 0;
  right: 2%;
  top: 6%;
  aspect-ratio: 1;
  background:
    radial-gradient(closest-side, rgba(12, 242, 93, 0.12), transparent 70%),
    radial-gradient(closest-side, rgba(2, 115, 94, 0.55), rgba(2, 89, 81, 0.25) 60%, transparent 100%);
  border: 1px solid rgba(255, 255, 255, 0.07);
}

.contact-stage__mascot {
  left: 0;
  filter: drop-shadow(0 24px 40px rgba(0, 0, 0, 0.35));
}

/* Over the open paw: a warm light the headset floats in. */
.contact-stage__glow {
  left: 70%;
  top: 44%;
  width: 40%;
  aspect-ratio: 1;
  translate: -50% -50%;
  background: radial-gradient(closest-side, rgba(255, 255, 255, 0.85), rgba(12, 242, 93, 0.35) 35%, transparent 75%);
  mix-blend-mode: screen;
  animation: contact-glow 4s ease-in-out infinite alternate;
}
.contact-headset {
  left: 75%;
  top: 31%;
  width: 35%;
  translate: -50% -50%;
  filter: drop-shadow(0 16px 22px rgba(0, 0, 0, 0.4));
  animation: contact-float 4s ease-in-out infinite alternate;
}
.contact-headset__dot {
  animation: contact-typing 1.4s ease-in-out infinite;
}
.contact-headset__dot:nth-of-type(2) {
  animation-delay: 0.2s;
}
.contact-headset__dot:nth-of-type(3) {
  animation-delay: 0.4s;
}

/* The little cards around, each drifting on its own beat. */
.contact-card {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 13px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.28);
  animation: contact-float 5.5s ease-in-out infinite alternate;
  animation-delay: var(--float-delay, 0s);
}
.contact-card--team {
  left: 0;
  top: 4%;
}
.contact-card--help {
  right: 0;
  top: 2%;
  max-width: 44%;
  padding: 12px 16px;
  border-radius: 16px 16px 16px 4px;
  background: linear-gradient(135deg, var(--color-nova-teal), var(--color-nova-teal-deep));
  border: 1px solid rgba(12, 242, 93, 0.35);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.25;
  color: #fff;
}
.contact-card--thumb {
  left: -2%;
  top: 50%;
  width: 50px;
  height: 50px;
  padding: 0;
  justify-content: center;
  border-radius: 14px 14px 14px 4px;
  background: var(--color-nova-teal);
  border: 1px solid rgba(12, 242, 93, 0.4);
}
.contact-card--stars {
  left: 0;
  bottom: 9%;
  padding: 10px 14px;
}
.contact-card--reply {
  right: 0;
  top: 60%;
}
.contact-card--chart {
  right: 3%;
  bottom: 7%;
  height: 54px;
  padding: 10px 12px;
  align-items: flex-end;
  gap: 5px;
}
.contact-card__colon {
  animation: contact-blink 2s steps(1) infinite;
}

@media (max-width: 759px) {
  .contact-card {
    padding: 7px 10px;
    gap: 8px;
    border-radius: 12px;
  }
  .contact-card--help {
    padding: 9px 12px;
    font-size: 13px;
  }
  .contact-card--thumb {
    width: 40px;
    height: 40px;
  }
  .contact-card--chart {
    height: 44px;
  }
}

@keyframes contact-float {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(-10px);
  }
}
@keyframes contact-glow {
  from {
    opacity: 0.75;
    scale: 0.94;
  }
  to {
    opacity: 1;
    scale: 1.06;
  }
}
@keyframes contact-typing {
  0%,
  60%,
  100% {
    opacity: 0.45;
    transform: translateY(0);
  }
  30% {
    opacity: 1;
    transform: translateY(-3px);
  }
}
@keyframes contact-blink {
  50% {
    opacity: 0.2;
  }
}
</style>
