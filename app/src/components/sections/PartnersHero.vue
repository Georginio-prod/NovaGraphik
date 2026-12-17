<script setup lang="ts">
import { computed } from 'vue'
import type { Partner } from '@/lib/api'
import { initials, orbitAngles, splitOrbits } from '@/lib/pageHeroes'
import LogoCompass from '@/components/base/LogoCompass.vue'
import NButton from '@/components/base/NButton.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Constellation": our partners orbit the Nova compass on two rings turning in
// opposite directions, each logo staying upright, under a sky of faint stars.
type OrbitingPartner = Pick<Partner, 'id' | 'name' | 'logo_url'>

const props = defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
  partners: OrbitingPartner[]
}>()

const INNER_CAPACITY = 4
const OUTER_CAPACITY = 8
// Radii in hundredths of the orbit's width (the rings are drawn to match).
const INNER_RADIUS = 27
const OUTER_RADIUS = 45
// The outer ring starts half a step round so its logos fall between the inner ones.
const OUTER_OFFSET_DEGREES = 22.5

const { t } = useI18n()
const orbits = computed(() => splitOrbits(props.partners, INNER_CAPACITY, OUTER_CAPACITY))

function placeOnOrbit(partners: OrbitingPartner[], radius: number, offsetDegrees = 0) {
  const angles = orbitAngles(partners.length, offsetDegrees)
  return partners.map((partner, index) => ({
    partner,
    style: { '--angle': `${angles[index]}deg`, '--radius': `${radius}cqw` },
  }))
}

const innerSlots = computed(() => placeOnOrbit(orbits.value.inner, INNER_RADIUS))
const outerSlots = computed(() => placeOnOrbit(orbits.value.outer, OUTER_RADIUS, OUTER_OFFSET_DEGREES))
</script>

<template>
  <PageHero :eyebrow="eyebrow" :title="title" :accent="accent" :intro="intro" surface="nuit">
    <template #backdrop>
      <div class="partners-hero__stars absolute inset-0" />
      <div class="absolute right-[10%] top-1/2 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-nova-teal/25 blur-[130px]" />
    </template>

    <template #actions>
      <NButton variant="accent" size="lg" icon="arrow-right" to="/contact" class="!rounded-full">{{ t.partners.becomePartner }}</NButton>
    </template>

    <div aria-hidden="true" class="partners-orbit relative mx-auto w-full max-w-[520px] aspect-square">
      <div class="absolute inset-[23%] rounded-full border border-white/15" />
      <div class="absolute inset-[5%] rounded-full border border-dashed border-white/20" />

      <div class="absolute inset-[39%] grid place-items-center rounded-full bg-nova-navy-900 shadow-[0_0_60px_rgba(12,242,93,0.25)]">
        <LogoCompass class="partners-orbit__compass w-[78%] h-[78%] text-white" />
      </div>

      <div class="partners-orbit__track partners-orbit__track--inner absolute inset-0">
        <div v-for="{ partner, style } in innerSlots" :key="partner.id" class="partners-orbit__slot" :style="style">
          <div class="partners-orbit__badge w-[clamp(54px,15cqw,80px)]" :title="partner.name">
            <img v-if="partner.logo_url" :src="partner.logo_url" alt="" class="w-full h-full object-contain" decoding="async" />
            <span v-else class="font-display font-bold text-nova-navy text-[clamp(16px,4.5cqw,24px)]">{{ initials(partner.name) }}</span>
          </div>
        </div>
      </div>

      <div class="partners-orbit__track partners-orbit__track--outer absolute inset-0">
        <div v-for="{ partner, style } in outerSlots" :key="partner.id" class="partners-orbit__slot" :style="style">
          <div class="partners-orbit__badge w-[clamp(46px,12cqw,66px)]" :title="partner.name">
            <img v-if="partner.logo_url" :src="partner.logo_url" alt="" class="w-full h-full object-contain" decoding="async" />
            <span v-else class="font-display font-bold text-nova-navy text-[clamp(14px,3.6cqw,20px)]">{{ initials(partner.name) }}</span>
          </div>
        </div>
      </div>
    </div>
  </PageHero>
</template>

<style scoped>
.partners-hero__stars {
  background-image:
    radial-gradient(1.5px 1.5px at 24px 36px, rgba(255, 255, 255, 0.55), transparent),
    radial-gradient(1px 1px at 132px 88px, rgba(255, 255, 255, 0.45), transparent),
    radial-gradient(1.5px 1.5px at 206px 162px, rgba(12, 242, 93, 0.55), transparent),
    radial-gradient(1px 1px at 72px 196px, rgba(255, 255, 255, 0.4), transparent),
    radial-gradient(1px 1px at 180px 24px, rgba(255, 255, 255, 0.35), transparent);
  background-size: 240px 220px;
  animation: partners-twinkle 5s ease-in-out infinite alternate;
}

/* Lengths in cqw follow the orbit's own width, so the rings scale with it. */
.partners-orbit {
  container-type: inline-size;
}
.partners-orbit__compass {
  animation: partners-spin 40s linear infinite;
}

.partners-orbit__track--inner {
  --orbit-duration: 48s;
  animation: partners-spin var(--orbit-duration) linear infinite;
}
.partners-orbit__track--outer {
  --orbit-duration: 76s;
  animation: partners-spin var(--orbit-duration) linear infinite reverse;
}

.partners-orbit__slot {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: rotate(var(--angle)) translateX(var(--radius)) rotate(calc(var(--angle) * -1));
}

/* Each badge turns back exactly as much as its track turns, so logos stay upright. */
.partners-orbit__badge {
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  padding: 18%;
  border-radius: 9999px;
  background: #fff;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.35);
  translate: -50% -50%;
  animation: partners-spin var(--orbit-duration) linear infinite;
}
.partners-orbit__track--inner .partners-orbit__badge {
  animation-direction: reverse;
}

@keyframes partners-spin {
  to {
    rotate: 360deg;
  }
}
@keyframes partners-twinkle {
  from {
    opacity: 0.45;
  }
  to {
    opacity: 1;
  }
}
</style>
