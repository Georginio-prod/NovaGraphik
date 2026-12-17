<script setup lang="ts">
import { mailtoHref, useContacts } from '@/composables/useContacts'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Le caviardage": a sheet of the policy floats over the turning compass while
// ink bars sweep across its lines, hiding then giving them back, under a seal.
defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
}>()

interface DocumentLine {
  /** Share of the sheet's width, in percent. */
  width: number
  isRedacted: boolean
}

const DOCUMENT_LINES: DocumentLine[] = [
  { width: 92, isRedacted: false },
  { width: 78, isRedacted: true },
  { width: 86, isRedacted: false },
  { width: 64, isRedacted: true },
  { width: 90, isRedacted: false },
  { width: 72, isRedacted: true },
  { width: 82, isRedacted: false },
  { width: 48, isRedacted: false },
]
// Seconds between two bars starting their sweep.
const REDACTION_STAGGER_S = 0.45

const { t } = useI18n()
const { email } = useContacts()
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="marine">
    <template #backdrop>
      <img src="/assets/compass-mark-white.png" alt="" class="privacy-hero__compass absolute right-[-8%] top-1/2 w-[min(78vw,760px)] opacity-[0.06]" />
      <div class="absolute -left-40 -bottom-40 w-[520px] h-[520px] rounded-full bg-nova-teal/30 blur-[120px]" />
    </template>

    <template #actions>
      <NButton variant="ghostDark" size="lg" icon="mail" :href="mailtoHref(email)" class="!rounded-full">{{ t.privacy.exerciseRights }}</NButton>
    </template>

    <div aria-hidden="true" class="privacy-sheet relative mx-auto w-full max-w-[400px]">
      <div class="rounded-xl bg-white p-7 tab:p-8 shadow-[0_40px_80px_rgba(0,0,0,0.35)]">
        <div class="flex items-center justify-between">
          <span class="font-glyphic text-[11px] font-semibold tracking-[0.22em] uppercase text-nova-teal">{{ eyebrow }}</span>
          <span class="w-10 h-10 rounded-full bg-nova-navy grid place-items-center">
            <NIcon name="lock" :size="18" color="#0cf25d" />
          </span>
        </div>
        <div class="mt-5 h-4 w-2/3 rounded-sm bg-nova-navy" />
        <div class="mt-7 flex flex-col gap-3.5">
          <div
            v-for="(line, index) in DOCUMENT_LINES"
            :key="index"
            class="relative h-2.5 rounded-full bg-nova-cloud overflow-hidden"
            :style="{ width: `${line.width}%` }"
          >
            <span
              v-if="line.isRedacted"
              class="privacy-sheet__redaction absolute inset-0 rounded-full bg-nova-navy-900"
              :style="{ animationDelay: `${index * REDACTION_STAGGER_S}s` }"
            />
          </div>
        </div>
      </div>
      <span class="privacy-sheet__seal absolute -left-6 -bottom-6 w-[84px] h-[84px] rounded-full bg-nova-lime grid place-items-center shadow-nova-lime">
        <NIcon name="shield-check" :size="34" color="#042b16" />
      </span>
    </div>
  </PageHero>
</template>

<style scoped>
.privacy-hero__compass {
  translate: 0 -50%;
  animation: privacy-turn 120s linear infinite;
}
.privacy-sheet {
  rotate: 2deg;
  animation: privacy-float 7s ease-in-out infinite;
}
.privacy-sheet__redaction {
  transform: scaleX(0);
  transform-origin: left;
  animation: privacy-redact 6s var(--ease-nova) infinite;
}
.privacy-sheet__seal {
  animation: privacy-seal 3.2s ease-in-out infinite;
}

/* The bar sweeps in from the left, holds, then withdraws to the right. */
@keyframes privacy-redact {
  0%,
  10% {
    transform: scaleX(0);
    transform-origin: left;
  }
  28%,
  68% {
    transform: scaleX(1);
    transform-origin: left;
  }
  69% {
    transform-origin: right;
  }
  86%,
  100% {
    transform: scaleX(0);
    transform-origin: right;
  }
}
@keyframes privacy-turn {
  to {
    rotate: 360deg;
  }
}
@keyframes privacy-float {
  0%,
  100% {
    translate: 0 0;
  }
  50% {
    translate: 0 -12px;
  }
}
@keyframes privacy-seal {
  0%,
  100% {
    scale: 1;
  }
  50% {
    scale: 1.07;
  }
}
</style>
