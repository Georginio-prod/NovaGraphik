<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { useContacts } from '@/composables/useContacts'
import { useSettings } from '@/composables/useSettings'
import { EXPRESS_DEADLINE, WEEK_DEADLINE, formatAdjustmentRate } from '@/lib/quote'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'
import PageBanner from '@/components/sections/PageBanner.vue'
import QuoteRequestForm from '@/components/quote/QuoteRequestForm.vue'

const { get, load } = useSettings()
onMounted(load)

const { contacts } = useContacts()
const socials = computed<[string, string][]>(() =>
  (
    [
      ['instagram', get('social_instagram')],
      ['facebook', get('social_facebook')],
      ['youtube', get('social_youtube')],
      ['tiktok', get('social_tiktok')],
    ] as [string, string][]
  ).filter((s) => s[1]),
)
</script>

<template>
  <div>
    <PageBanner
      eyebrow="Contact · Devis"
      title="Parlons de votre projet"
      intro="Composez votre projet, l'estimation suit chaque choix : nous revenons vers vous sous 24 h avec une proposition sur mesure."
    />
    <section class="py-11 tab:py-16 pb-16 tab:pb-24 bg-nova-paper" aria-labelledby="quote-request-title">
      <NContainer>
        <!-- On desktop the intro and the contact details share the left column;
             on smaller screens the contact details come after the form. -->
        <div
          class="grid grid-cols-1 items-start gap-10 desk:gap-x-14 desk:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] desk:grid-rows-[auto_1fr]"
        >
          <div class="flex flex-col gap-4 desk:col-start-1 desk:row-start-1">
            <NEyebrow>Estimation instantanée</NEyebrow>
            <h2
              id="quote-request-title"
              class="m-0 font-display font-semibold text-[clamp(32px,4.2vw,52px)] leading-[1.02] tracking-tight text-fg-1"
            >Donnons vie à votre marque.</h2>
            <p class="m-0 text-[16px] leading-relaxed text-fg-2">
              Choisissez vos prestations et votre délai, puis laissez vos coordonnées : on s'occupe du reste.
            </p>
            <p class="m-0 text-[14px] leading-relaxed text-fg-2">
              Prix « à partir de » issus de notre
              <RouterLink to="/grille-tarifaire" class="text-nova-teal font-semibold">grille tarifaire</RouterLink>.
              Livraison en 48 h au prix normal, express en 24 h à
              {{ formatAdjustmentRate(EXPRESS_DEADLINE.priceAdjustmentRate) }}, ou une semaine à
              {{ formatAdjustmentRate(WEEK_DEADLINE.priceAdjustmentRate) }} (hors sites web).
            </p>
          </div>

          <QuoteRequestForm class="desk:col-start-2 desk:row-start-1 desk:row-span-2" />

          <div class="desk:col-start-1 desk:row-start-2 border-t border-line pt-8">
            <div class="text-[11px] tracking-wider uppercase text-fg-3 font-semibold">Nous joindre</div>
            <div class="flex flex-col gap-[18px] mt-5">
              <component
                :is="contact.href ? 'a' : 'div'"
                v-for="contact in contacts"
                :key="contact.label"
                :href="contact.href"
                class="group flex items-center gap-3.5 no-underline"
              >
                <div class="w-11 h-11 rounded-md bg-nova-fog grid place-items-center shrink-0">
                  <NIcon :name="contact.icon" :size="18" color="#02735e" />
                </div>
                <div class="min-w-0">
                  <div class="text-[11px] tracking-wider uppercase text-fg-3 font-semibold">{{ contact.label }}</div>
                  <div
                    class="text-[15px] text-fg-1 font-medium break-words"
                    :class="{ 'transition-colors duration-nova group-hover:text-nova-teal': contact.href }"
                  >
                    {{ contact.value }}
                  </div>
                </div>
              </component>
            </div>
            <div v-if="socials.length" class="mt-8 flex gap-3">
              <a
                v-for="[icon, href] in socials"
                :key="icon"
                :href="href"
                target="_blank"
                rel="noopener"
                class="w-[42px] h-[42px] rounded-md bg-nova-navy grid place-items-center cursor-pointer hover:bg-nova-navy-700 transition-colors duration-nova"
              >
                <NIcon :name="icon" :size="18" color="#fff" />
              </a>
            </div>
          </div>
        </div>
      </NContainer>
    </section>
  </div>
</template>
