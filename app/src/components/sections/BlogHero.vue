<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import type { Article } from '@/lib/api'
import { novaGrad } from '@/lib/gradients'
import { deckDepth } from '@/lib/pageHeroes'
import { useAutoCycle } from '@/composables/useAutoCycle'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "La une qui tourne": the newest articles as a fanned deck of covers on ruled
// paper. Every few seconds the front card is tossed aside and slips to the back.
// A zoomed-in echo of the same deck turns with it in the backdrop, floating.
const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  /** Newest first. */
  articles: Article[]
  /** In-page anchor of the article list. */
  listAnchor: string
}>()

const DECK_SIZE = 4
const TURN_INTERVAL_MS = 5200

const { t, localePath } = useI18n()
const deck = computed(() => props.articles.slice(0, DECK_SIZE))
const { activeIndex, goTo } = useAutoCycle(() => deck.value.length, TURN_INTERVAL_MS)

// The card that just left the front plays the toss before settling at the back.
const tossedIndex = ref<number | null>(null)
watch(activeIndex, (_, previousIndex) => (tossedIndex.value = previousIndex))

const depthOf = (index: number) => deckDepth(index, activeIndex.value, deck.value.length)
const cardStyle = (index: number) => ({ '--depth': depthOf(index), zIndex: DECK_SIZE - depthOf(index) })
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="encre">
    <template #backdrop>
      <div class="blog-hero__ruling absolute inset-0" />
      <div class="absolute right-[6%] top-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-nova-teal/30 blur-[140px]" />
      <div v-if="deck.length" class="blog-echo absolute">
        <div class="blog-echo__float absolute inset-0">
          <div
            v-for="(article, index) in deck"
            :key="article.id"
            class="blog-deck__card absolute inset-0 rounded-xl overflow-hidden"
            :class="{ 'is-tossed': index === tossedIndex }"
            :style="[cardStyle(index), { background: novaGrad(index) }]"
          >
            <img v-if="article.cover_image" :src="article.cover_image" alt="" class="absolute inset-0 w-full h-full object-cover" decoding="async" />
            <div class="absolute inset-0 bg-gradient-to-t from-nova-navy-900/80 to-transparent" />
          </div>
        </div>
      </div>
      <div class="blog-echo__veil absolute inset-0" />
      <div class="absolute top-0 bottom-0 left-[7%] w-px bg-nova-lime/20" />
    </template>

    <template #actions>
      <NButton variant="ghostDark" size="lg" icon="chevron-down" :to="listAnchor" class="!rounded-full">
        {{ t.blog.allArticles }}
      </NButton>
    </template>

    <div v-if="deck.length" class="mx-auto w-full max-w-[460px]">
      <div class="relative h-[400px] tab:h-[470px]">
        <div class="absolute left-0 bottom-0 right-[54px] top-[48px]">
          <RouterLink
            v-for="(article, index) in deck"
            :key="article.id"
            :to="localePath(`/blogs/${article.slug}`)"
            class="blog-deck__card group absolute inset-0 rounded-xl overflow-hidden no-underline shadow-[0_36px_70px_rgba(0,0,0,0.4)]"
            :class="{ 'is-tossed': index === tossedIndex }"
            :style="[cardStyle(index), { background: novaGrad(index) }]"
            :tabindex="depthOf(index) === 0 ? undefined : -1"
            :aria-hidden="depthOf(index) !== 0"
            @animationend="tossedIndex = null"
          >
            <img
              v-if="article.cover_image"
              :src="article.cover_image"
              alt=""
              class="absolute inset-0 w-full h-full object-cover transition-transform duration-nova-slow ease-nova group-hover:scale-105"
              decoding="async"
            />
            <img
              v-else
              src="/assets/compass-mark-white.png"
              alt=""
              class="absolute -right-10 -top-10 w-56 opacity-10"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-nova-navy-900 via-nova-navy-900/55 to-transparent" />
            <div class="absolute inset-x-0 bottom-0 p-6 tab:p-7 flex flex-col gap-2.5">
              <span class="font-glyphic text-[11px] font-semibold tracking-[0.2em] uppercase text-nova-lime">
                {{ [article.category, article.date].filter(Boolean).join(' · ') }}
              </span>
              <span class="font-display text-[26px] tab:text-[30px] font-semibold leading-[1.08] text-white line-clamp-3">
                {{ article.title }}
              </span>
              <span class="inline-flex items-center gap-2 text-[14px] font-semibold text-white/85 transition-colors duration-nova group-hover:text-nova-lime">
                {{ t.blog.readMore }} <NIcon name="arrow-right" :size="16" />
              </span>
            </div>
          </RouterLink>
        </div>
      </div>

      <div v-if="deck.length > 1" class="mt-6 flex items-center gap-1 pr-[54px]">
        <button
          v-for="(article, index) in deck"
          :key="article.id"
          type="button"
          class="h-11 px-1 flex items-center bg-transparent border-0 cursor-pointer"
          :aria-label="article.title"
          :aria-current="index === activeIndex"
          @click="goTo(index)"
        >
          <span
            class="block h-1.5 rounded-full transition-[width,background-color] duration-nova-slow"
            :class="index === activeIndex ? 'w-9 bg-nova-lime' : 'w-2.5 bg-white/35'"
          />
        </button>
      </div>
    </div>
  </PageHero>
</template>

<style scoped>
.blog-hero__ruling {
  background-image: repeating-linear-gradient(to bottom, transparent 0 43px, rgba(255, 255, 255, 0.06) 43px 44px);
  mask-image: radial-gradient(ellipse 80% 90% at 70% 55%, #000 10%, transparent 75%);
}

/* The echo: the same deck, zoomed in behind the hero and floating slowly. */
.blog-echo {
  width: 406px;
  height: 422px;
  left: 50%;
  top: 50%;
  margin: -211px 0 0 -203px;
  transform: translate(6vw, 4%) scale(2.4);
  opacity: 0.45;
  filter: blur(1.5px);
}
.blog-echo__float {
  animation: blog-echo-float 11s ease-in-out infinite alternate;
}
@keyframes blog-echo-float {
  0% {
    transform: translate(0, 0) rotate(0deg);
  }
  50% {
    transform: translate(-10px, -16px) rotate(-1.2deg);
  }
  100% {
    transform: translate(8px, -6px) rotate(0.8deg);
  }
}

/* Keeps the title and the front deck readable over the echo. */
.blog-echo__veil {
  background:
    linear-gradient(90deg, var(--color-nova-navy-900) 6%, color-mix(in srgb, var(--color-nova-navy-900) 62%, transparent) 42%, transparent 78%),
    linear-gradient(0deg, var(--color-nova-navy-900), transparent 30%);
}

/* Cards further back sit higher, to the right, smaller and turned a little more. */
.blog-deck__card {
  transform: translate(calc(var(--depth) * 18px), calc(var(--depth) * -16px)) rotate(calc(var(--depth) * 3deg - 2deg))
    scale(calc(1 - var(--depth) * 0.05));
  opacity: calc(1 - var(--depth) * 0.2);
  transition:
    transform 900ms var(--ease-nova),
    opacity 900ms var(--ease-nova);
}
.blog-deck__card.is-tossed {
  animation: blog-deck-toss 1000ms var(--ease-nova);
}

/* Tossed out to the left above the deck, then slipped in at the back. */
@keyframes blog-deck-toss {
  0% {
    transform: translate(0, 0) rotate(-2deg) scale(1);
    opacity: 1;
    z-index: 10;
  }
  45% {
    transform: translate(-72%, 8%) rotate(-16deg) scale(0.96);
    opacity: 1;
    z-index: 10;
  }
  55% {
    z-index: 0;
    opacity: 0.5;
  }
}
</style>
