<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useViewport } from '@/composables/useViewport'
import { useSiteContent } from '@/composables/useSiteContent'
import { useTeam } from '@/composables/useTeam'
import { usePortfolio } from '@/composables/usePortfolio'
import { useServices } from '@/composables/useEditable'
import { coverTransitionName, featuredProjects, serviceThumbnails } from '@/lib/portfolio'
import { whatsappMessage } from '@/lib/whatsapp'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import NCropFrame from '@/components/base/NCropFrame.vue'
import WhatsAppButton from '@/components/base/WhatsAppButton.vue'
import ServiceCompass from '@/components/sections/ServiceCompass.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import CmsContentSection from '@/components/sections/CmsContentSection.vue'
import AboutSection from '@/components/sections/AboutSection.vue'
import TeamOrgChart from '@/components/sections/TeamOrgChart.vue'

const { isMobile, isTablet } = useViewport()
const isCompact = computed(() => isMobile.value || isTablet.value)

// Services are editable from /admin/services. The fallback keeps the compass
// drawn while the API loads.
const SERVICES_FALLBACK = [
  'Identité visuelle', 'Supports imprimés', 'Réseaux sociaux', 'Motion design',
  '3D / 2D', 'Photo & reportage', 'Web & UX/UI', 'Email marketing',
].map((title) => ({ id: null as number | null, title, description: '' }))

const { items: liveServices, loaded: servicesLoaded, load: loadServices } = useServices()
const services = computed(() =>
  servicesLoaded.value && liveServices.value.length ? liveServices.value : SERVICES_FALLBACK,
)
const serviceTitles = computed(() => services.value.map((service) => service.title))

const site = useSiteContent('home')
const { customSections } = site
const { members: teamMembers, load: loadTeam } = useTeam()
const { items: portfolioItems, load: loadPortfolio } = usePortfolio()

onMounted(() => {
  site.load()
  loadTeam()
  loadPortfolio()
  loadServices()
})

// ── Compass: the chosen service and its latest visuals ──────────────────────
const THUMBNAIL_COUNT = 4
const chosenIndex = ref<number | null>(null)

const firstIndexWithProjects = computed(() => {
  const index = services.value.findIndex(
    (service) => service.id != null && portfolioItems.value.some((item) => item.service_id === service.id),
  )
  return Math.max(index, 0)
})
const activeIndex = computed(() => chosenIndex.value ?? firstIndexWithProjects.value)
const activeService = computed(() => services.value[activeIndex.value])
const activeThumbnails = computed(() => {
  const serviceId = activeService.value?.id
  return serviceId == null ? [] : serviceThumbnails(portfolioItems.value, serviceId, THUMBNAIL_COUNT)
})

// ── Selected work ───────────────────────────────────────────────────────────
const FEATURED_COUNT = 4
const featured = computed(() => featuredProjects(portfolioItems.value, FEATURED_COUNT))
// Desktop mosaic: a tall first project, two stacked in the middle, the last offset on the right.
const MOSAIC_PLACEMENT = ['desk:row-span-2', '', '', 'desk:col-start-3 desk:row-start-1 desk:mt-24']
const serviceTitleOf = (serviceId: number | null) =>
  services.value.find((service) => service.id === serviceId)?.title ?? ''

// "Qui sommes-nous" sits right after the hero; the other CMS sections follow the team.
const ABOUT_TYPE = 'Qui sommes-nous'
const aboutSection = computed(() => customSections.value.find((s) => s.type === ABOUT_TYPE))
const trailingSections = computed(() => customSections.value.filter((s) => s.type !== ABOUT_TYPE))

const HERO_TITLE_DEFAULT = 'Votre image, dans la bonne direction.'
const HERO_SUB_DEFAULT =
  'Identité, print, motion, photo, web : choisissez un cap sur la boussole, nous vous montrons ce que nous avons déjà réalisé dans cette direction.'
const PORTFOLIO_TITLE_DEFAULT = 'Travaux choisis'
const PORTFOLIO_INTRO_DEFAULT = 'Des projets livrés à Lomé et au-delà, présentés comme ils ont été imprimés, publiés ou diffusés.'
const TEAM_TITLE_DEFAULT = "L'équipe Nova"
const TEAM_INTRO_DEFAULT =
  'Une équipe passionnée qui met sa créativité et son sens du détail au service de votre réussite.'
</script>

<template>
  <div>
    <section class="bg-nova-navy-900 text-white">
      <NContainer>
        <div
          class="grid items-center gap-10"
          :class="isCompact ? 'grid-cols-1 py-14' : 'grid-cols-[1fr_minmax(0,600px)] py-[88px]'"
        >
          <div>
            <NEyebrow on-dark v-enter="0">Agence de communication visuelle à Lomé</NEyebrow>
            <h1
              v-enter="1"
              class="font-sans font-extrabold font-wide text-[clamp(38px,5.6vw,74px)] leading-[1.02] tracking-[-0.02em] mt-5 mb-6 max-w-[680px]"
            >{{ site.title('Hero', HERO_TITLE_DEFAULT) }}</h1>
            <p v-enter="2" class="text-[18px] leading-relaxed text-fg-on-dark-2 max-w-[540px] m-0">
              {{ site.body('Hero', HERO_SUB_DEFAULT) }}
            </p>
            <div v-enter="3" class="flex gap-3.5 flex-wrap mt-9">
              <NButton variant="accent" size="lg" to="/estimer">Estimer mon projet</NButton>
              <WhatsAppButton tone="onDark" size="lg" :message="whatsappMessage.general()" source="home_hero" />
            </div>
          </div>

          <div v-enter="2">
            <ServiceCompass
              :directions="serviceTitles"
              :active="activeIndex"
              :labelled="!isCompact"
              @select="chosenIndex = $event"
            />
            <div v-if="isCompact" class="flex gap-2 overflow-x-auto pb-1 -mx-5 px-5" role="tablist" aria-label="Services">
              <button
                v-for="(title, i) in serviceTitles"
                :key="title"
                type="button"
                role="tab"
                :aria-selected="i === activeIndex"
                class="shrink-0 h-9 px-3.5 rounded-full border-[1.5px] text-[14px] font-medium cursor-pointer"
                :class="i === activeIndex ? 'bg-nova-lime border-nova-lime text-nova-navy-900 font-bold' : 'bg-transparent border-nova-line-dark text-fg-on-dark-2'"
                @click="chosenIndex = i"
              >{{ title }}</button>
            </div>
          </div>
        </div>

        <div class="pb-14 desk:pb-[72px]" aria-live="polite">
          <p class="text-[15px] text-fg-on-dark-2 m-0 mb-4 flex flex-wrap gap-x-3 gap-y-1 items-baseline">
            <b class="text-nova-lime font-semibold">{{ activeService?.title }}</b>
            <span>{{ activeService?.description }}</span>
          </p>
          <div v-if="activeThumbnails.length" class="flex gap-3.5 overflow-x-auto -mx-5 px-5 tab:mx-0 tab:px-0">
            <RouterLink
              v-for="thumb in activeThumbnails"
              :key="thumb.src"
              :to="`/portfolio/${thumb.slug}`"
              class="shrink-0 block rounded-[3px] overflow-hidden focus-visible:outline-2 focus-visible:outline-nova-lime"
            >
              <img :src="thumb.src" :alt="thumb.title" loading="lazy" class="w-[150px] h-[150px] object-cover block" />
            </RouterLink>
          </div>
          <p v-else class="text-[15px] text-fg-on-dark-2 m-0">
            Pas encore de projet publié dans cette direction.
            <RouterLink to="/estimer" class="text-white underline underline-offset-4">Estimez le vôtre</RouterLink>
          </p>
        </div>
      </NContainer>
    </section>

    <AboutSection v-if="aboutSection" :section="aboutSection" :team-count="teamMembers.length" />

    <section v-if="featured.length" class="py-16 tab:py-24 bg-nova-paper">
      <NContainer>
        <div class="flex justify-between items-end gap-6 mb-12">
          <NSectionHeader
            :title="site.title('Portfolios', PORTFOLIO_TITLE_DEFAULT)"
            :intro="site.body('Portfolios', PORTFOLIO_INTRO_DEFAULT)"
          />
          <RouterLink
            v-if="!isMobile"
            to="/portfolios"
            class="shrink-0 font-semibold text-[15px] text-fg-1 no-underline border-b-[1.5px] border-current pb-1"
          >Tout le portfolio</RouterLink>
        </div>

        <div class="grid grid-cols-1 desk:grid-cols-[minmax(0,1.1fr)_1fr_1fr] gap-x-14 gap-y-12 items-start">
          <RouterLink
            v-for="(project, i) in featured"
            :key="project.id"
            :to="`/portfolio/${project.slug}`"
            v-reveal="i * 70"
            class="group flex flex-col gap-8 no-underline"
            :class="MOSAIC_PLACEMENT[i]"
          >
            <NCropFrame>
              <img
                :src="project.cover_image"
                :alt="project.title"
                loading="lazy"
                class="block w-full object-cover"
                :class="i === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]'"
                :style="{ viewTransitionName: coverTransitionName(project.slug) }"
              />
            </NCropFrame>
            <span class="flex flex-col gap-0.5">
              <span class="font-semibold text-[16px] text-fg-1 group-hover:text-nova-teal transition-colors duration-nova">{{ project.title }}</span>
              <span class="font-display italic text-[19px] text-fg-2">
                {{ project.client || serviceTitleOf(project.service_id) || project.category }}
              </span>
            </span>
          </RouterLink>
        </div>

        <NButton v-if="isMobile" variant="ghost" icon="arrow-right" to="/portfolios" block class="mt-10">
          Tout le portfolio
        </NButton>
      </NContainer>
    </section>

    <section v-if="site.has('Équipe') && teamMembers.length" id="equipe" class="py-16 tab:py-24 bg-nova-fog scroll-mt-20">
      <NContainer>
        <NSectionHeader
          eyebrow="Notre équipe"
          :title="site.title('Équipe', TEAM_TITLE_DEFAULT)"
          align="center"
          :intro="site.body('Équipe', TEAM_INTRO_DEFAULT)"
        />
        <TeamOrgChart :members="teamMembers" />
      </NContainer>
    </section>

    <CmsContentSection
      v-for="(s, i) in trailingSections"
      :key="s.id"
      :section="s"
      :alt="i % 2 === 1"
    />

    <CtaBand />
  </div>
</template>
