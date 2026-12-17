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
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

const FALLBACK_PARTNERS = [
  { id: -1, name: 'Visiosphere', logo_url: '' },
  { id: -2, name: 'Atelier Sahel', logo_url: '' },
  { id: -3, name: 'Téranga', logo_url: '' },
  { id: -4, name: 'Sat Media', logo_url: '' },
  { id: -5, name: 'Lomé Co', logo_url: '' },
  { id: -6, name: 'Kara Digital', logo_url: '' },
]
const { t } = useI18n()
const { items: livePartners, loaded: pLoaded, load: loadPartners } = usePartners()
const { items: liveTestis, loaded: tLoaded, load: loadTestis } = useTestimonials()
onMounted(() => { loadPartners(); loadTestis() })
const PARTNERS = computed(() => (pLoaded.value && livePartners.value.length ? livePartners.value : FALLBACK_PARTNERS))
const TESTIMONIALS = computed(() => (tLoaded.value && liveTestis.value.length ? liveTestis.value : t.value.partners.fallbackTestimonials))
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

    <section class="py-11 tab:py-16 bg-nova-paper">
      <NContainer>
        <PartnerLogoWall :partners="PARTNERS" />
      </NContainer>
    </section>

    <section class="pt-6 tab:pt-10 pb-16 tab:pb-24 bg-nova-fog">
      <NContainer>
        <NSectionHeader :eyebrow="t.partners.reviewsEyebrow" :title="t.partners.reviewsTitle" align="center" />
        <div class="grid gap-6 mt-8 tab:mt-12 grid-cols-1 tab:grid-cols-2 desk:grid-cols-3">
          <div
            v-for="(testimonial, i) in TESTIMONIALS"
            :key="i"
            v-reveal="i * 80"
            class="bg-nova-surface border border-line rounded-lg p-8 shadow-nova-sm flex flex-col gap-5"
          >
            <NIcon name="quote" :size="30" color="#0cf25d" />
            <p class="font-display text-xl leading-snug italic text-fg-1 m-0 flex-1">{{ t.partners.quote(testimonial.quote) }}</p>
            <div class="flex items-center gap-3 border-t border-line pt-[18px]">
              <div class="w-[42px] h-[42px] rounded-full shrink-0" :style="{ background: novaGrad(i) }" />
              <div>
                <div class="font-semibold text-sm text-fg-1">{{ testimonial.author_name }}</div>
                <div class="text-xs text-fg-3">{{ testimonial.author_role }}</div>
              </div>
            </div>
          </div>
        </div>
        <div class="text-center mt-14">
          <NEyebrow class="mb-4">{{ t.partners.join }}</NEyebrow>
          <NButton variant="primary" size="lg" icon="arrow-right" to="/contact">{{ t.partners.becomePartner }}</NButton>
        </div>
      </NContainer>
    </section>

    <CtaBand />
  </div>
</template>
