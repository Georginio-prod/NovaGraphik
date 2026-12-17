<script setup lang="ts">
import { computed } from 'vue'
import { useNow } from '@vueuse/core'
import { clockParts } from '@/lib/pageHeroes'
import { mailtoHref, telHref, useContacts } from '@/composables/useContacts'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Le signal": a compass radar sweeps around Lomé, pulses going out from the
// studio, with our live local time and the ways to reach us pinned around it.
defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  /** In-page anchor of the quote request form. */
  formAnchor: string
}>()

const STUDIO_TIME_ZONE = 'Africa/Lome'
const PULSE_COUNT = 3

const { t } = useI18n()
const { email, phone, location } = useContacts()

const CLOCK_REFRESH_MS = 10_000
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
      <NButton variant="accent" size="lg" icon="chevron-down" :to="formAnchor" class="!rounded-full">{{ t.contact.startQuote }}</NButton>
      <NButton variant="ghostDark" size="lg" icon="phone" :href="telHref(phone)" class="!rounded-full">{{ t.contact.callUs }}</NButton>
    </template>

    <div class="relative mx-auto w-full max-w-[480px] aspect-square">
      <div aria-hidden="true" class="absolute inset-0">
        <div class="absolute inset-0 rounded-full border border-white/12" />
        <div class="absolute inset-[17%] rounded-full border border-white/10" />
        <div class="absolute inset-[34%] rounded-full border border-white/10" />
        <div class="absolute inset-y-0 left-1/2 w-px bg-white/8" />
        <div class="absolute inset-x-0 top-1/2 h-px bg-white/8" />

        <div class="contact-radar__sweep absolute inset-0 rounded-full" />
        <span
          v-for="pulse in PULSE_COUNT"
          :key="pulse"
          class="contact-radar__pulse absolute inset-0 rounded-full border border-nova-lime/60"
          :style="{ animationDelay: `${(pulse - 1) * 1.2}s` }"
        />

        <span
          v-for="(letter, index) in t.contact.cardinals"
          :key="letter"
          class="contact-radar__cardinal font-glyphic"
          :class="`is-${index}`"
        >{{ letter }}</span>

        <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-nova-lime shadow-[0_0_24px_6px_rgba(12,242,93,0.55)]" />
      </div>

      <div class="absolute left-1/2 top-[calc(50%+22px)] -translate-x-1/2 contact-chip">
        <NIcon name="map-pin" :size="15" color="#0cf25d" />{{ location }}
      </div>

      <div class="absolute left-0 top-[6%] contact-chip">
        <span class="text-fg-on-dark-3">{{ t.contact.localTime }}</span>
        <span class="font-semibold text-white tabular-nums">
          {{ studioClock.hours }}<span class="contact-chip__colon">:</span>{{ studioClock.minutes }}
        </span>
      </div>

      <a :href="mailtoHref(email)" class="absolute left-0 bottom-[8%] contact-chip contact-chip--link">
        <NIcon name="mail" :size="15" color="#0cf25d" />{{ email }}
      </a>
      <a :href="telHref(phone)" class="absolute right-0 top-[6%] contact-chip contact-chip--link">
        <NIcon name="phone" :size="15" color="#0cf25d" />{{ phone }}
      </a>
    </div>
  </PageHero>
</template>

<style scoped>
.contact-radar__sweep {
  /* Bright leading edge, fading trail behind it as it turns clockwise. */
  background: conic-gradient(from 0deg, transparent 0 285deg, rgba(12, 242, 93, 0.26) 360deg);
  animation: contact-sweep 6s linear infinite;
}
.contact-radar__pulse {
  scale: 0.04;
  opacity: 0;
  animation: contact-pulse 3.6s cubic-bezier(0.16, 1, 0.3, 1) infinite;
}

.contact-radar__cardinal {
  position: absolute;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: rgba(255, 255, 255, 0.55);
  translate: -50% -50%;
}
.contact-radar__cardinal.is-0 {
  left: 50%;
  top: 4%;
  color: var(--color-nova-lime);
}
.contact-radar__cardinal.is-1 {
  left: 96%;
  top: 50%;
}
.contact-radar__cardinal.is-2 {
  left: 50%;
  top: 96%;
}
.contact-radar__cardinal.is-3 {
  left: 4%;
  top: 50%;
}

.contact-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  padding: 9px 14px;
  border-radius: 9999px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(2, 44, 61, 0.7);
  backdrop-filter: blur(14px);
  font-size: 13px;
  color: #fff;
  white-space: nowrap;
  text-decoration: none;
}
.contact-chip--link {
  transition: border-color var(--duration-nova) var(--ease-nova);
}
.contact-chip--link:hover {
  border-color: var(--color-nova-lime);
}
.contact-chip__colon {
  animation: contact-blink 2s steps(1) infinite;
}

@keyframes contact-sweep {
  to {
    rotate: 360deg;
  }
}
@keyframes contact-pulse {
  0% {
    scale: 0.04;
    opacity: 0.9;
  }
  100% {
    scale: 1;
    opacity: 0;
  }
}
@keyframes contact-blink {
  50% {
    opacity: 0.2;
  }
}
</style>
