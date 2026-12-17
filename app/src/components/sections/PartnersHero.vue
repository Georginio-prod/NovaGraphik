<script setup lang="ts">
import { ref } from 'vue'
import { useIntersectionObserver } from '@vueuse/core'
import { prefersReducedMotion } from '@/lib/gsap'
import NButton from '@/components/base/NButton.vue'
import PageHero from './PageHero.vue'
import { useI18n } from '@/i18n'

// "Le téléphone": a phone modelled in Blender and animated in After Effects
// (sources in motion/partenaires-telephone). It zooms into its screen, the
// partners' logos slide by, someone writes a review and sends it, then it zooms
// out and starts again. The video sits in a rounded window on the hero's ink;
// it plays only while on screen, and stands still for reduced motion.
defineProps<{
  eyebrow: string
  title: string
  accent: string
  intro: string
}>()

const VIDEO = {
  webm: '/assets/partners/telephone-partenaires.webm',
  mp4: '/assets/partners/telephone-partenaires.mp4',
  poster: '/assets/partners/telephone-partenaires.webp',
}

const { t } = useI18n()
const video = ref<HTMLVideoElement | null>(null)

useIntersectionObserver(video, ([entry]) => {
  const element = video.value
  if (!element) return
  if (entry?.isIntersecting) element.play().catch(() => {})
  else element.pause()
})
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

    <div
      class="partners-phone relative mx-auto w-full max-w-[560px] aspect-square overflow-hidden rounded-[28px] bg-nova-ink ring-1 ring-white/10"
      aria-hidden="true"
    >
      <img v-if="prefersReducedMotion" :src="VIDEO.poster" alt="" class="w-full h-full object-cover" decoding="async" />
      <video
        v-else
        ref="video"
        class="w-full h-full object-cover"
        :poster="VIDEO.poster"
        autoplay
        muted
        loop
        playsinline
        disablepictureinpicture
        preload="auto"
      >
        <source :src="VIDEO.webm" type="video/webm" />
        <source :src="VIDEO.mp4" type="video/mp4" />
      </video>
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

/* A quiet window: the video's ink matches the hero's, the frame shows when the
   phone zooms in and its white screen reaches the edges. */
.partners-phone {
  box-shadow: 0 40px 90px -40px rgba(0, 0, 0, 0.7);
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
