<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useFaq } from '@/composables/useEditable'
import NContainer from '@/components/base/NContainer.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import { useI18n } from '@/i18n'

// The first questions of the FAQ (in the order set in /espace-nova/faq), one open at
// a time; the full list lives on /faq.
const HOME_QUESTION_COUNT = 5

const { t, localePath } = useI18n()
const { items, load } = useFaq()
onMounted(load)

const questions = computed(() => items.value.slice(0, HOME_QUESTION_COUNT))
const openId = ref<number | null>(null)

function toggle(id: number) {
  openId.value = openId.value === id ? null : id
}

const questionNumber = (index: number) => String(index + 1).padStart(2, '0')
</script>

<template>
  <section v-if="questions.length" id="faq" class="py-16 tab:py-24 bg-nova-paper scroll-mt-20">
    <NContainer>
      <div class="grid gap-10 desk:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] desk:gap-16 items-start">
        <div class="desk:sticky desk:top-28">
          <NSectionHeader :eyebrow="t.homeFaq.eyebrow" :title="t.homeFaq.title" :intro="t.homeFaq.intro" />
          <div class="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <NButton variant="primary" icon="arrow-right" to="/faq">{{ t.homeFaq.seeAll }}</NButton>
            <span class="text-[14px] text-fg-3">
              {{ t.homeFaq.otherQuestion }}
              <RouterLink :to="localePath('/contact')" class="font-semibold text-nova-teal no-underline hover:underline">
                {{ t.homeFaq.writeUs }}
              </RouterLink>
            </span>
          </div>
        </div>

        <ol class="list-none m-0 p-0 border-t border-line">
          <li
            v-for="(item, index) in questions"
            :key="item.id"
            v-reveal="index * 70"
            class="faq-item border-b border-line"
            :class="{ 'is-open': openId === item.id }"
          >
            <h3 class="m-0">
              <button
                :id="`home-faq-q-${item.id}`"
                type="button"
                class="group flex w-full items-start gap-4 tab:gap-6 py-5 tab:py-6 text-left bg-transparent border-0 cursor-pointer font-sans"
                :aria-expanded="openId === item.id"
                :aria-controls="`home-faq-a-${item.id}`"
                @click="toggle(item.id)"
              >
                <span
                  class="faq-item__number font-glyphic text-[12px] tracking-[0.18em] pt-1.5 text-fg-3 transition-colors duration-nova"
                >{{ questionNumber(index) }}</span>
                <span
                  class="flex-1 font-display font-semibold text-[18px] tab:text-[21px] leading-snug text-fg-1 transition-colors duration-nova group-hover:text-nova-teal"
                >{{ item.question }}</span>
                <span
                  class="faq-item__toggle grid place-items-center shrink-0 w-9 h-9 rounded-full border border-line-strong text-nova-teal transition-[transform,background,border-color,color] duration-nova-slow ease-nova-out"
                >
                  <NIcon name="plus" :size="17" />
                </span>
              </button>
            </h3>
            <div
              :id="`home-faq-a-${item.id}`"
              role="region"
              :aria-labelledby="`home-faq-q-${item.id}`"
              class="faq-item__answer grid"
              :inert="openId !== item.id"
            >
              <div class="overflow-hidden">
                <p
                  class="faq-item__text m-0 pb-6 pl-[42px] tab:pl-[54px] pr-12 text-[15.5px] leading-relaxed text-fg-2 whitespace-pre-line"
                >{{ item.answer }}</p>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </NContainer>
  </section>
</template>

<style scoped>
/* The answer unfolds to its own height: grid rows animate from 0fr to 1fr. */
.faq-item__answer {
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--duration-nova-slow) var(--ease-nova-out);
}
.faq-item__text {
  opacity: 0;
  transform: translateY(-6px);
  transition:
    opacity var(--duration-nova-slow) var(--ease-nova),
    transform var(--duration-nova-slow) var(--ease-nova-out);
}
.faq-item.is-open .faq-item__answer {
  grid-template-rows: 1fr;
}
.faq-item.is-open .faq-item__text {
  opacity: 1;
  transform: none;
  transition-delay: 80ms;
}
.faq-item.is-open .faq-item__number {
  color: var(--color-nova-teal);
}
.faq-item.is-open .faq-item__toggle {
  transform: rotate(135deg);
  background: var(--color-nova-lime);
  border-color: var(--color-nova-lime);
  color: #042b16;
}
@media (prefers-reduced-motion: reduce) {
  .faq-item__answer,
  .faq-item__text,
  .faq-item__toggle {
    transition: none;
  }
}
</style>
