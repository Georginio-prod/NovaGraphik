<script setup lang="ts">
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'
import { CHRISTMAS_ARTICLE, CHRISTMAS_POSTER, rememberChristmasGreeting } from '@/lib/christmas'
import { bindPunctuation } from '@/lib/typography'

// The agency's Christmas poster, which comes up over the site to wish each visitor
// a merry Christmas. App.vue mounts it in season only, once per visit.

/** Time to see where one has arrived before the greeting covers the page. */
const OPENING_DELAY_MS = 1200

const { t } = useI18n()
const route = useRoute()
const dialog = ref<HTMLDialogElement | null>(null)
const isPosterLoaded = ref(false)
const isPublicPage = computed(() => route.matched.length > 0 && !route.meta.bare)

const stopWaiting = watchEffect((onCleanup) => {
  if (!isPosterLoaded.value || !isPublicPage.value) return
  const timer = setTimeout(greet, OPENING_DELAY_MS)
  onCleanup(() => clearTimeout(timer))
})

function greet() {
  stopWaiting()
  rememberChristmasGreeting()
  // Whoever is reading the article already has the wish before their eyes.
  if (route.params.slug !== CHRISTMAS_ARTICLE.slug) dialog.value?.showModal()
}

function close() {
  dialog.value?.close()
}

// Following the link, or going back, leaves the greeting behind.
watch(() => route.path, close)
</script>

<template>
  <dialog ref="dialog" class="greeting" :aria-label="t.christmas.title" @click.self="close">
    <div class="greeting__snow" aria-hidden="true" />
    <!-- Takes the focus on opening, rather than one of its buttons. -->
    <div class="greeting__panel" tabindex="-1" autofocus>
      <img
        class="greeting__poster"
        :src="CHRISTMAS_POSTER"
        :alt="t.christmas.posterAlt"
        width="900"
        height="1277"
        fetchpriority="low"
        @load="isPosterLoaded = true"
      />
      <div class="greeting__card">
        <h2 class="greeting__title">{{ bindPunctuation(t.christmas.title) }}</h2>
        <p class="greeting__text">{{ t.christmas.text }}</p>
        <NButton :to="`/blogs/${CHRISTMAS_ARTICLE.slug}`" icon="arrow-right">{{ t.christmas.readMessage }}</NButton>
        <button type="button" class="greeting__dismiss" @click="close">{{ t.christmas.dismiss }}</button>
      </div>
      <button type="button" class="greeting__close" :aria-label="t.common.close" @click="close">
        <NIcon name="x" :size="18" />
      </button>
    </div>
  </dialog>
</template>

<style scoped>
.greeting {
  /* Clear space kept around the window. */
  --greeting-margin: 16px;
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  padding: var(--greeting-margin);
  background: none;
  overflow: hidden auto;
  overscroll-behavior: contain;
  /* The poster arrives from below: no scrollbar while it is on its way. */
  scrollbar-width: none;
}
.greeting[open] {
  display: grid;
}
.greeting::backdrop {
  background: rgb(2 44 61 / 0.78);
  backdrop-filter: blur(6px);
}
/* The page stays still behind it. On touch screens only: with a mouse, the scrollbar
   would go and the page shift. */
@media (pointer: coarse) {
  :global(html:has(.greeting[open])) {
    overflow: hidden;
  }
}

/* A click beside the poster or the card falls through to the dialog, which closes. */
.greeting__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(400px, 100%);
  max-height: calc(100dvh - 2 * var(--greeting-margin));
  margin: auto;
  outline: none;
  pointer-events: none;
}
.greeting__panel > * {
  pointer-events: auto;
}

/* On a phone the card covers the foot of the poster (address and QR code), up to the
   mascot's shoes. A short screen crops the poster around the wish and the face. */
.greeting__poster {
  flex: 0 1 auto;
  width: calc(100% - 20px);
  height: auto;
  min-height: 200px;
  object-fit: cover;
  object-position: 50% 25%;
  box-shadow: 0 24px 60px rgb(1 22 31 / 0.45);
}
.greeting__card {
  /* Folded against the poster, before it opens. */
  --fold: inset(0 0 100%);
  --fold-shift: translateY(-24px);
  position: relative;
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-start;
  margin: -19.4% 0 0 20px;
  padding: 24px 24px 10px;
  background: var(--color-nova-surface);
  box-shadow: 0 24px 60px rgb(1 22 31 / 0.35);
}
.greeting__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: min(32px, 7.5vw);
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 0.98;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--color-fg-1);
}
.greeting__text {
  margin: 10px 0 16px;
  font-family: var(--font-display);
  font-size: 17.5px;
  font-weight: 500;
  line-height: 1.36;
  text-wrap: pretty;
  color: var(--color-fg-1);
}
.greeting__dismiss {
  padding: 12px 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-fg-2);
  text-underline-offset: 4px;
  cursor: pointer;
}
.greeting__dismiss:hover {
  color: var(--color-fg-1);
  text-decoration: underline;
}
.greeting__close {
  position: absolute;
  top: -8px;
  right: 0;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--color-nova-surface);
  color: var(--color-fg-2);
  box-shadow: var(--shadow-nova-md);
  cursor: pointer;
}
.greeting__close:hover {
  color: var(--color-fg-1);
}
.greeting :is(a, button):focus-visible {
  outline: 2px solid var(--color-nova-teal);
  outline-offset: 3px;
}
html.dark .greeting :is(a, button):focus-visible {
  outline-color: var(--color-nova-teal-300);
}

/* Room for both side by side: the whole poster, the card lapping over its edge.
   Every size follows the height of the poster. */
@media (min-width: 760px), (min-width: 560px) and (orientation: landscape) {
  .greeting {
    --greeting-margin: clamp(16px, 5.6dvh, 48px);
  }
  .greeting__panel {
    --poster: min(100dvh - 2 * var(--greeting-margin), 760px, 78vw - 1.56 * var(--greeting-margin));
    display: grid;
    grid-template-columns: auto max(300px, 0.56 * var(--poster));
    width: auto;
    max-height: none;
  }
  .greeting__poster {
    align-self: center;
    width: auto;
    height: var(--poster);
  }
  .greeting__card {
    --fold: inset(0 100% 0 0);
    --fold-shift: translateX(-32px);
    justify-content: center;
    margin: calc(0.045 * var(--poster)) 0 calc(0.045 * var(--poster)) calc(-0.11 * var(--poster));
    padding: 10px calc(0.073 * var(--poster));
  }
  .greeting__title {
    /* On a low screen the title comes level with the close button: it keeps clear of it. */
    padding-right: clamp(0px, 440px - var(--poster), 40px);
    font-size: max(26px, 0.079 * var(--poster));
  }
  .greeting__text {
    margin: calc(0.03 * var(--poster)) 0 calc(0.045 * var(--poster));
    font-size: max(16px, 0.032 * var(--poster));
  }
  .greeting__close {
    top: calc(0.045 * var(--poster) + 12px);
    right: 12px;
    background: var(--color-nova-fog);
    box-shadow: none;
  }
}

/* Two sheets of flakes, each sliding down by the height of its own pattern. */
.greeting__snow {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}
.greeting__snow::before,
.greeting__snow::after {
  content: '';
  position: absolute;
  inset: calc(-1 * var(--fall)) 0 0;
  background-size: var(--width) var(--fall);
}
.greeting__snow::before {
  --width: 430px;
  --fall: 610px;
  --time: 13s;
  background-image:
    radial-gradient(3.5px at 62px 88px, #fff 35%, transparent),
    radial-gradient(2.5px at 318px 142px, #fff 35%, transparent),
    radial-gradient(3px at 176px 296px, #fff 35%, transparent),
    radial-gradient(4px at 372px 402px, #fff 30%, transparent),
    radial-gradient(2.5px at 94px 516px, #fff 35%, transparent);
  opacity: 0.8;
}
.greeting__snow::after {
  --width: 290px;
  --fall: 370px;
  --time: 17s;
  background-image:
    radial-gradient(1.8px at 34px 52px, #fff 40%, transparent),
    radial-gradient(1.4px at 208px 98px, #fff 40%, transparent),
    radial-gradient(2px at 126px 184px, #fff 40%, transparent),
    radial-gradient(1.5px at 262px 246px, #fff 40%, transparent),
    radial-gradient(1.8px at 78px 318px, #fff 40%, transparent);
  opacity: 0.55;
}

/* The poster is put up, then the card unfolds from its edge. */
@media (prefers-reduced-motion: no-preference) {
  .greeting__snow::before,
  .greeting__snow::after {
    animation: snowfall var(--time) linear infinite;
  }
  .greeting[open] .greeting__poster {
    animation: poster-up 760ms var(--ease-nova-out) backwards;
  }
  .greeting[open] .greeting__card {
    animation: card-unfold 700ms var(--ease-nova-out) 320ms backwards;
  }
  .greeting[open] .greeting__close {
    animation: close-in 300ms var(--ease-nova) 760ms backwards;
  }
}
@keyframes snowfall {
  to {
    transform: translateY(var(--fall));
  }
}
@keyframes poster-up {
  from {
    opacity: 0;
    transform: translateY(64px) rotate(-4deg) scale(0.94);
  }
}
@keyframes card-unfold {
  from {
    clip-path: var(--fold);
    transform: var(--fold-shift);
  }
  to {
    clip-path: inset(-90px);
  }
}
@keyframes close-in {
  from {
    opacity: 0;
  }
}

/* Fades in and out as a whole. */
.greeting,
.greeting::backdrop {
  opacity: 0;
  transition:
    opacity var(--duration-nova) var(--ease-nova),
    display var(--duration-nova) allow-discrete,
    overlay var(--duration-nova) allow-discrete;
}
.greeting[open],
.greeting[open]::backdrop {
  opacity: 1;
}
@starting-style {
  .greeting[open],
  .greeting[open]::backdrop {
    opacity: 0;
  }
}
</style>
