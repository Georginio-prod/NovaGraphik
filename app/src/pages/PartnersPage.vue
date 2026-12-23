<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { usePartners, useTestimonials } from '@/composables/useEditable'
import { useViewport } from '@/composables/useViewport'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import PartnersHero from '@/components/sections/PartnersHero.vue'
import PartnerLogoWall from '@/components/sections/PartnerLogoWall.vue'
import TestimonialMarquee from '@/components/sections/TestimonialMarquee.vue'
import FeedbackSection from '@/components/sections/FeedbackSection.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { partnerTestimonials } from '@/lib/partners'
import { useI18n } from '@/i18n'

// Empty tiles hold the place while the partners load: no invented names.
const FALLBACK_PARTNERS = Array.from({ length: 11 }, (_, index) => ({ id: -1 - index, name: '', logo_url: '' }))
const { t } = useI18n()
const { isMobile } = useViewport()
const { items: livePartners, loaded: pLoaded, load: loadPartners } = usePartners()
const { items: liveTestis, load: loadTestis } = useTestimonials()
onMounted(() => { loadPartners(); loadTestis() })
const PARTNERS = computed(() => (pLoaded.value && livePartners.value.length ? livePartners.value : FALLBACK_PARTNERS))

// Only words from our partners, each with its logo: the texts in the code, or
// the one written for that partner in the dashboard.
const TESTIMONIALS = computed(() => partnerTestimonials(t.value.partners.testimonials, liveTestis.value, livePartners.value))
// Two bands scrolling in opposite directions; one on a phone, or when there are
// too few cards for two bands to fill the screen.
const MIN_FOR_TWO_BANDS = 8
const TESTIMONIAL_BANDS = computed(() => {
  const all = TESTIMONIALS.value
  if (isMobile.value || all.length < MIN_FOR_TWO_BANDS) return [all]
  return [all.filter((_, i) => i % 2 === 0), all.filter((_, i) => i % 2 === 1)]
})

// Same page: Vue Router does not scroll for a hash alone, so scroll directly.
function goToTestimonials() {
  document.getElementById('temoignages')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <div>
    <PartnersHero
      :eyebrow="t.partners.eyebrow"
      :title="t.partners.title"
      :accent="t.partners.accent"
      :intro="t.partners.intro"
      :partners="livePartners"
    />

    <section class="py-14 tab:py-20 bg-nova-paper" aria-labelledby="partners-wall-title">
      <NContainer>
        <div class="grid items-center gap-10 desk:gap-14 desk:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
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
      </NContainer>
      <div v-if="TESTIMONIALS.length" v-reveal class="flex flex-col gap-3 mt-8 tab:mt-10">
        <TestimonialMarquee v-for="(band, index) in TESTIMONIAL_BANDS" :key="index" :items="band" :reverse="index === 1" />
      </div>
      <NContainer>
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
