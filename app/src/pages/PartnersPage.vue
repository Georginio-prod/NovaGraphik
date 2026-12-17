<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { usePartners, useTestimonials } from '@/composables/useEditable'
import { novaGrad } from '@/lib/gradients'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import PartnersHero from '@/components/sections/PartnersHero.vue'
import PartnerLogoWall from '@/components/sections/PartnerLogoWall.vue'
import FeedbackSection from '@/components/sections/FeedbackSection.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { partnerTestimonials } from '@/lib/partners'
import { useI18n } from '@/i18n'

// Empty tiles hold the place while the partners load: no invented names.
const FALLBACK_PARTNERS = Array.from({ length: 10 }, (_, index) => ({ id: -1 - index, name: '', logo_url: '' }))
const { t } = useI18n()
const { items: livePartners, loaded: pLoaded, load: loadPartners } = usePartners()
const { items: liveTestis, load: loadTestis } = useTestimonials()
onMounted(() => { loadPartners(); loadTestis() })
const PARTNERS = computed(() => (pLoaded.value && livePartners.value.length ? livePartners.value : FALLBACK_PARTNERS))
// Only words from our partners, each with its logo: the texts in the code, or
// the one written for that partner in the dashboard.
// Same page: Vue Router does not scroll for a hash alone, so scroll directly.
function goToTestimonials() {
  document.getElementById('temoignages')?.scrollIntoView({ behavior: 'smooth' })
}

const TESTIMONIALS = computed(() => partnerTestimonials(t.value.partners.testimonials, liveTestis.value, livePartners.value))
</script>

<template>
  <div>
    <PartnersHero
      :eyebrow="t.partners.eyebrow"
      :title="t.partners.title"
      :accent="t.partners.accent"
      :intro="t.partners.intro"
      :partners="PARTNERS"
    />

    <section class="py-14 tab:py-20 bg-nova-paper" aria-labelledby="partners-wall-title">
      <NContainer>
        <div class="grid items-center gap-10 desk:gap-14 desk:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
          <div v-reveal class="max-w-[560px]">
            <NEyebrow class="mb-3.5">{{ t.partners.wallEyebrow }}</NEyebrow>
            <h2
              id="partners-wall-title"
              class="font-display font-semibold text-[clamp(28px,3.6vw,42px)] leading-[1.1] tracking-tight text-fg-1 m-0"
            >
              {{ t.partners.wallTitle }}
            </h2>
            <p class="text-[16px] leading-relaxed text-fg-2 mt-4 mb-7">{{ t.partners.wallText }}</p>
            <NButton variant="accent" icon="chevron-down" @click="goToTestimonials">{{ t.partners.wallCta }}</NButton>
          </div>
          <PartnerLogoWall :partners="PARTNERS" />
        </div>
      </NContainer>
    </section>

    <section id="temoignages" class="pt-6 tab:pt-10 pb-16 tab:pb-24 bg-nova-fog scroll-mt-[var(--nav-h)]">
      <NContainer>
        <NSectionHeader
          :eyebrow="t.partners.reviewsEyebrow"
          :title="t.partners.reviewsTitle"
          :intro="t.partners.reviewsIntro"
          align="center"
        />
        <!-- Centred rows: an incomplete last row sits in the middle, whatever the count. -->
        <div v-if="TESTIMONIALS.length" class="flex flex-wrap justify-center gap-6 mt-8 tab:mt-12">
          <figure
            v-for="(testimonial, i) in TESTIMONIALS"
            :key="testimonial.key"
            v-reveal="(i % 3) * 80"
            class="m-0 w-full tab:w-[calc((100%-24px)/2)] desk:w-[calc((100%-48px)/3)] bg-nova-surface border border-line rounded-lg p-7 shadow-nova-sm flex flex-col gap-5"
          >
            <NIcon name="quote" :size="28" color="#0cf25d" />
            <blockquote class="font-display text-xl leading-snug italic text-fg-1 m-0 flex-1">{{ t.partners.quote(testimonial.quote) }}</blockquote>
            <figcaption class="flex items-center gap-3 border-t border-line pt-[18px]">
              <img
                v-if="testimonial.logo"
                :src="testimonial.logo"
                alt=""
                loading="lazy"
                class="w-12 h-12 rounded-md object-contain bg-white border border-line p-1 shrink-0"
              />
              <div v-else class="w-12 h-12 rounded-full shrink-0" :style="{ background: novaGrad(i) }" />
              <div class="min-w-0">
                <div class="font-semibold text-sm text-fg-1">{{ testimonial.author_name }}</div>
                <div class="text-xs text-fg-3">{{ testimonial.author_role }}</div>
              </div>
            </figcaption>
          </figure>
        </div>
        <div class="text-center mt-14">
          <NEyebrow class="mb-4">{{ t.partners.join }}</NEyebrow>
          <NButton variant="primary" size="lg" icon="arrow-right" to="/contact">{{ t.partners.becomePartner }}</NButton>
        </div>
      </NContainer>
    </section>

    <FeedbackSection />

    <CtaBand />
  </div>
</template>
