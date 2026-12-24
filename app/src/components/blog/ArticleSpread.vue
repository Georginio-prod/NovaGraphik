<script setup lang="ts">
import NEyebrow from '@/components/base/NEyebrow.vue'
import { bindPunctuation } from '@/lib/typography'

// The blog's layout: a photo, a white card lapping over its edge and a round
// badge on its corner. Every size follows the width it is given, so a card of the
// article list is the article page in small. Too narrow for the two side by side,
// the card laps over the foot of the photo instead.
withDefaults(
  defineProps<{
    /** Small line above the title. */
    eyebrow: string
    title: string
    titleTag?: 'h1' | 'h2' | 'h3'
    /** Words on the badge; no badge without them. */
    badge?: string
    /** Width / height of the photo. */
    photoRatio?: number
    /** The card holds a whole article: text at reading size, photo kept in view as it scrolls by. */
    reading?: boolean
  }>(),
  { titleTag: 'h2', photoRatio: 15 / 16 },
)
</script>

<template>
  <div class="spread" :class="{ 'is-reading': reading }" :style="{ '--photo-ratio': photoRatio }">
    <div class="spread__grid">
      <div class="spread__photo">
        <div class="spread__frame">
          <slot name="photo" />
          <span v-if="badge" class="spread__badge"><span>{{ badge }}</span></span>
        </div>
      </div>
      <div class="spread__card">
        <NEyebrow v-if="eyebrow" class="spread__eyebrow dark:text-nova-teal-300">{{ eyebrow }}</NEyebrow>
        <component :is="titleTag" class="spread__title">{{ bindPunctuation(title) }}</component>
        <div class="spread__text"><slot /></div>
        <div class="spread__action"><slot name="action" /></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Fills its grid cell, so that the cards of a row are the same height. */
.spread {
  container-type: inline-size;
  height: 100%;
}
.spread__grid {
  display: grid;
  grid-template-rows: auto 1fr;
  height: 100%;
}
.spread__photo {
  margin-right: 20px;
}
/* Its own format at least, and as tall as the row when the card is taller. Above
   the card there is room for a taller photo: our 5:6 posters show whole. */
.spread__frame {
  position: relative;
  width: 100%;
  height: 100%;
  aspect-ratio: min(var(--photo-ratio), 5 / 6);
}

.spread__badge {
  position: absolute;
  top: -14px;
  left: -10px;
  display: grid;
  place-items: center;
  width: clamp(84px, 25cqw, 112px);
  aspect-ratio: 1;
  border-radius: 50%;
  background: var(--color-nova-navy-900);
  color: #fff;
  font-family: var(--font-glyphic);
  font-size: clamp(13px, 4.2cqw, 17px);
  font-weight: 600;
  letter-spacing: 0.1em;
  line-height: 1.15;
  text-align: center;
  text-transform: uppercase;
  transform: rotate(-12deg);
  pointer-events: none;
}
/* One word per line, centred without the space that follows the last letter. */
.spread__badge > span {
  width: min-content;
  margin-right: -0.1em;
}

.spread__card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin: -24px 0 0 20px;
  padding: 28px 22px 30px;
  background: var(--color-nova-surface);
  box-shadow: var(--shadow-nova-md);
}
.spread__eyebrow {
  margin-bottom: 12px;
  font-size: 10.5px;
  letter-spacing: 0.16em;
}
.spread__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(26px, 8.4cqw, 40px);
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--color-fg-1);
}
.spread__text {
  margin-top: 16px;
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 500;
  line-height: 1.42;
  color: var(--color-fg-1);
}
.spread__text :slotted(p) {
  margin: 0;
}
.spread__text :slotted(p + p) {
  margin-top: 0.8em;
}
/* The sentence that leads into the text. */
.spread__text :slotted(.spread-lead) {
  font-size: 1.12em;
  font-style: italic;
  line-height: 1.375;
  color: var(--color-fg-2);
}
.spread__action {
  margin-top: auto;
  padding-top: 24px;
}

@container (min-width: 500px) {
  /* The photo takes just over half the width, up to a height that fits a screen. */
  .spread__grid {
    grid-template-columns: min(55%, calc(780px * var(--photo-ratio))) minmax(0, 1fr);
    grid-template-rows: auto;
  }
  .spread__photo {
    margin-right: 0;
  }
  .spread__frame {
    aspect-ratio: var(--photo-ratio);
  }
  .is-reading .spread__frame {
    position: sticky;
    top: calc(var(--nav-h) + 24px);
    height: auto;
  }
  .spread__badge {
    top: -1.6cqw;
    left: -3.3cqw;
    width: 11.7cqw;
    font-size: 1.75cqw;
  }
  .spread__card {
    justify-content: center;
    margin: 2cqw 0 2cqw -5cqw;
    padding: 4.6cqw 4cqw 4.6cqw 5.6cqw;
  }
  .spread__eyebrow {
    margin-bottom: clamp(9px, 1.3cqw, 16px);
    font-size: clamp(9.5px, 1cqw, 12px);
  }
  .spread__title {
    font-size: clamp(21px, 4.1cqw, 48px);
  }
  .spread__text {
    margin-top: clamp(10px, 1.6cqw, 18px);
    font-size: clamp(16px, 1.65cqw, 19px);
  }
  .is-reading .spread__text {
    font-size: clamp(18px, 1.65cqw, 19px);
  }
  .spread__action {
    margin-top: 0;
    padding-top: clamp(16px, 2.6cqw, 30px);
  }
}
</style>
