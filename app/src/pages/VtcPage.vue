<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import { gsap, ScrollTrigger, NOVA, prefersReducedMotion } from '@/lib/gsap'
import NContainer from '@/components/base/NContainer.vue'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NButton from '@/components/base/NButton.vue'
import NSectionHeader from '@/components/base/NSectionHeader.vue'
import NField from '@/components/base/NField.vue'
import NIcon from '@/components/base/NIcon.vue'
import NPlaceholder from '@/components/base/NPlaceholder.vue'
import CtaBand from '@/components/sections/CtaBand.vue'
import { useI18n } from '@/i18n'

// Content (rebuilt from the live VTC landing) lives in the i18n messages.
// Numeric stats animate with a count-up; non-numeric values render as-is.
const { t, localePath } = useI18n()
const STATS = t.value.vtc.stats.map(({ value, decimals }) => ({ value, decimals }))

// ─── FAQ accordion (dynamic) ──────────────────────────────────────────────────
const openFaq = ref<number | null>(0)
function toggleFaq(i: number) {
  openFaq.value = openFaq.value === i ? null : i
}

// ─── Contact form (local state; submission wired to the existing CTA flow) ────
const form = ref({ prenom: '', nom: '', tel: '', email: '', zone: '', message: '' })

// ─── Count-up stats on enter ──────────────────────────────────────────────────
const statValues = ref<number[]>(STATS.map(() => 0))
const heroMark = ref<HTMLElement | null>(null)
let heroFloat: gsap.core.Tween | null = null
const countTweens: gsap.core.Tween[] = []

onMounted(() => {
  if (prefersReducedMotion) {
    statValues.value = STATS.map((s) => s.value)
    return
  }

  // Animated count-up — proxies tween from 0 to each stat value.
  STATS.forEach((s, i) => {
    const proxy = { v: 0 }
    countTweens.push(
      gsap.to(proxy, {
        v: s.value,
        duration: 1.1,
        delay: 0.2 + i * 0.08,
        ease: NOVA.ease,
        onUpdate: () => {
          statValues.value[i] = proxy.v
        },
      }),
    )
  })

  // Gentle continuous float on the hero badge for a "living" hero.
  if (heroMark.value) {
    heroFloat = gsap.to(heroMark.value, {
      y: -12,
      duration: 2.4,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    })
  }
})

onBeforeUnmount(() => {
  countTweens.forEach((t) => t.kill())
  heroFloat?.kill()
  ScrollTrigger.getAll().forEach((t) => t.kill())
})

function fmtStat(i: number): string {
  const { prefix, suffix, decimals } = t.value.vtc.stats[i]
  const value = statValues.value[i]
  const n = decimals ? value.toFixed(decimals).replace('.', t.value.vtc.decimalSeparator) : Math.round(value).toString()
  return `${prefix}${n}${suffix}`
}
</script>

<template>
  <div class="overflow-x-hidden">
    <!-- ─── HERO ─────────────────────────────────────────────────────────── -->
    <section class="relative overflow-hidden bg-gradient-to-br from-nova-navy-900 from-0% via-nova-navy via-45% to-nova-teal-deep">
      <img
        src="/assets/compass-mark-white.png"
        alt=""
        class="pointer-events-none absolute -right-[120px] top-1/2 w-[560px] -translate-y-1/2 opacity-[0.06]"
      />
      <NContainer>
        <div class="relative grid items-center gap-12 py-16 desk:grid-cols-[1.1fr_0.9fr] desk:py-[110px]">
          <div>
            <NEyebrow on-dark v-enter="0" class="mb-5">{{ t.vtc.heroEyebrow }}</NEyebrow>
            <h1
              v-enter="1"
              class="m-0 max-w-[640px] font-display text-[clamp(40px,6vw,72px)] font-semibold leading-[0.98] tracking-tight text-white"
            >
              {{ t.vtc.heroTitleBefore }}<span class="italic text-nova-lime">{{ t.vtc.heroTitleAccent }}</span>{{ t.vtc.heroTitleAfter }}
            </h1>
            <p v-enter="2" class="my-7 max-w-[520px] text-[18px] leading-relaxed text-fg-on-dark-2">
              {{ t.vtc.heroText }}
            </p>
            <div v-enter="3" class="flex flex-wrap gap-3.5">
              <NButton variant="accent" size="lg" icon="arrow-right" to="/contact">{{ t.vtc.heroQuote }}</NButton>
              <NButton variant="ghostDark" size="lg" to="/portfolios">{{ t.common.seeOurWork }}</NButton>
            </div>
          </div>

          <!-- Phone mockup -->
          <div v-enter="4" class="relative mx-auto hidden desk:block">
            <div
              ref="heroMark"
              class="relative mx-auto w-[260px] rounded-[2rem] border border-white/15 bg-white/[0.04] p-3 shadow-nova-lg backdrop-blur-sm"
            >
              <div class="rounded-[1.4rem] bg-nova-navy-900/80 p-5">
                <div class="mb-4 flex items-center gap-2">
                  <span class="h-2.5 w-2.5 rounded-full bg-nova-lime"></span>
                  <span class="text-[11px] font-glyphic uppercase tracking-[0.18em] text-fg-on-dark-3">{{ t.vtc.mockup.book }}</span>
                </div>
                <div class="space-y-3">
                  <div class="rounded-md bg-white/[0.06] px-3 py-2.5 text-[13px] text-fg-on-dark-2">{{ t.vtc.mockup.from }}</div>
                  <div class="rounded-md bg-white/[0.06] px-3 py-2.5 text-[13px] text-fg-on-dark-2">{{ t.vtc.mockup.to }}</div>
                  <div class="flex items-center justify-between rounded-md bg-nova-lime/15 px-3 py-2.5">
                    <span class="text-[13px] text-white">{{ t.vtc.mockup.estimate }}</span>
                    <span class="font-display text-lg font-semibold text-nova-lime">{{ t.vtc.mockup.price }}</span>
                  </div>
                  <div class="rounded-md bg-nova-lime py-2.5 text-center text-[13px] font-semibold text-[#042b16]">{{ t.vtc.mockup.bookNow }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Stats band -->
        <div
          class="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/10 bg-white/5 pb-16 desk:grid-cols-4 desk:pb-[90px]"
          style="background-color: rgba(255,255,255,0.04)"
        >
          <div
            v-for="(s, i) in t.vtc.stats"
            :key="i"
            v-reveal="i * 80"
            class="group bg-nova-navy-900/40 px-6 py-7 text-center transition-colors duration-nova ease-nova hover:bg-nova-navy-900/70"
          >
            <div class="font-display text-[clamp(30px,4vw,44px)] font-semibold leading-none text-nova-lime transition-transform duration-nova ease-nova group-hover:scale-110">
              {{ fmtStat(i) }}
            </div>
            <div class="mt-2 text-[12px] font-glyphic uppercase tracking-[0.16em] text-fg-on-dark-3">{{ s.label }}</div>
          </div>
        </div>
      </NContainer>
    </section>

    <!-- ─── PROBLÈME ─────────────────────────────────────────────────────── -->
    <section class="bg-nova-paper py-16 tab:py-24">
      <NContainer>
        <NSectionHeader
          :eyebrow="t.vtc.problemsEyebrow"
          :title="t.vtc.problemsTitle"
          :intro="t.vtc.problemsIntro"
        />
        <div class="mt-10 grid gap-[18px] tab:mt-14 tab:grid-cols-3">
          <div
            v-for="(p, i) in t.vtc.problems"
            :key="p.n"
            v-reveal:scale="i * 90"
            class="group relative overflow-hidden rounded-lg border border-line bg-nova-surface p-7 shadow-nova-xs transition-all duration-nova ease-nova hover:-translate-y-1.5 hover:border-nova-teal-300 hover:shadow-nova-lg"
          >
            <span class="absolute -right-2 -top-4 font-display text-[88px] font-semibold leading-none text-nova-fog transition-colors duration-nova group-hover:text-nova-lime-soft/50 select-none">{{ p.n }}</span>
            <div class="relative">
              <div class="grid h-12 w-12 place-items-center rounded-md bg-nova-fog text-nova-teal transition-colors duration-nova group-hover:bg-nova-lime group-hover:text-[#042b16]">
                <NIcon :name="p.icon" :size="22" />
              </div>
              <h3 class="mb-2 mt-5 font-sans text-lg font-semibold tracking-tight text-fg-1">{{ p.title }}</h3>
              <p class="m-0 text-[14px] leading-relaxed text-fg-2">{{ p.text }}</p>
            </div>
          </div>
        </div>
      </NContainer>
    </section>

    <!-- ─── BÉNÉFICES ────────────────────────────────────────────────────── -->
    <section class="bg-nova-fog py-16 tab:py-24">
      <NContainer>
        <NSectionHeader
          :eyebrow="t.vtc.benefitsEyebrow"
          :title="t.vtc.benefitsTitle"
          :intro="t.vtc.benefitsIntro"
        />
        <div class="mt-10 grid gap-[18px] tab:mt-14 tab:grid-cols-2 desk:grid-cols-4">
          <div
            v-for="(b, i) in t.vtc.benefits"
            :key="b.icon"
            v-reveal="i * 70"
            class="group rounded-lg border border-line bg-nova-surface p-7 shadow-nova-xs transition-all duration-nova ease-nova hover:-translate-y-1.5 hover:border-nova-teal-300 hover:shadow-nova-lg"
          >
            <div class="grid h-12 w-12 place-items-center rounded-md bg-nova-fog text-nova-teal transition-all duration-nova group-hover:rotate-6 group-hover:bg-nova-lime group-hover:text-[#042b16]">
              <NIcon :name="b.icon" :size="22" />
            </div>
            <h3 class="mb-2 mt-5 font-sans text-base font-semibold tracking-tight text-fg-1">{{ b.title }}</h3>
            <p class="m-0 text-[13.5px] leading-relaxed text-fg-3">{{ b.text }}</p>
          </div>
        </div>
      </NContainer>
    </section>

    <!-- ─── RÉALISATIONS ─────────────────────────────────────────────────── -->
    <section class="bg-nova-paper py-16 tab:py-24">
      <NContainer>
        <div class="mb-10 flex items-end justify-between gap-4">
          <NSectionHeader :eyebrow="t.vtc.worksEyebrow" :title="t.vtc.worksTitle" />
          <NButton variant="ghost" icon="arrow-right" to="/portfolios" class="hidden tab:inline-flex">{{ t.common.seeAll }}</NButton>
        </div>
        <div class="grid gap-[18px] tab:grid-cols-2 desk:grid-cols-4">
          <RouterLink
            v-for="(w, i) in t.vtc.works"
            :key="w.title"
            :to="localePath('/portfolios')"
            v-reveal="i * 70"
            class="group block overflow-hidden rounded-lg no-underline shadow-nova-xs transition-all duration-nova ease-nova hover:-translate-y-1.5 hover:shadow-nova-lg"
          >
            <div class="relative h-44 overflow-hidden">
              <NPlaceholder :idx="i + 1" :height="'100%'" radius="rounded-none" />
              <div class="absolute inset-0 bg-gradient-to-t from-nova-navy-900/80 via-nova-navy-900/10 to-transparent transition-transform duration-nova ease-nova group-hover:scale-105"></div>
              <span class="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-nova-lime/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#042b16] opacity-0 transition-opacity duration-nova group-hover:opacity-100">
                <span class="h-1.5 w-1.5 rounded-full bg-[#042b16]"></span> {{ t.vtc.online }}
              </span>
            </div>
            <div class="border border-t-0 border-line bg-nova-surface p-5">
              <div class="text-[10px] font-glyphic uppercase tracking-[0.16em] text-nova-teal">{{ w.tag }}</div>
              <h3 class="my-1.5 font-display text-xl font-semibold tracking-tight text-fg-1">{{ w.title }}</h3>
              <p class="m-0 text-[13px] leading-snug text-fg-3">{{ w.desc }}</p>
              <div class="mt-3 flex items-center gap-1.5 text-[12px] font-semibold text-nova-teal opacity-0 transition-all duration-nova -translate-x-1 group-hover:translate-x-0 group-hover:opacity-100">
                {{ t.common.seeProject }} <NIcon name="arrow-right" :size="14" />
              </div>
            </div>
          </RouterLink>
        </div>
      </NContainer>
    </section>

    <!-- ─── FLUX (recherche → site → réservation) ────────────────────────── -->
    <section class="relative overflow-hidden bg-nova-navy-900 py-16 tab:py-24">
      <NContainer>
        <NSectionHeader
          on-dark
          align="center"
          :eyebrow="t.vtc.flowEyebrow"
          :title="t.vtc.flowTitle"
          :intro="t.vtc.flowIntro"
        />
        <div class="mt-12 flex flex-col items-stretch gap-4 tab:flex-row tab:items-center tab:justify-center">
          <template v-for="(f, i) in t.vtc.flow" :key="f.icon">
            <div
              v-reveal:scale="i * 120"
              class="group flex-1 rounded-lg border border-white/10 bg-white/[0.04] p-7 text-center transition-all duration-nova ease-nova hover:-translate-y-1.5 hover:border-nova-lime/40 hover:bg-white/[0.07]"
            >
              <div class="mx-auto grid h-14 w-14 place-items-center rounded-full bg-nova-lime/15 text-nova-lime transition-transform duration-nova group-hover:scale-110">
                <NIcon :name="f.icon" :size="26" />
              </div>
              <h3 class="mb-1.5 mt-4 font-sans text-base font-semibold text-white">{{ f.title }}</h3>
              <p class="m-0 text-[13px] leading-snug text-fg-on-dark-2">{{ f.text }}</p>
            </div>
            <div v-if="i < t.vtc.flow.length - 1" class="grid place-items-center text-nova-lime tab:rotate-0 rotate-90">
              <NIcon name="arrow-right" :size="24" />
            </div>
          </template>
        </div>
      </NContainer>
    </section>

    <!-- ─── TARIFS ───────────────────────────────────────────────────────── -->
    <section class="bg-nova-fog py-16 tab:py-24">
      <NContainer>
        <NSectionHeader
          align="center"
          :eyebrow="t.vtc.offersEyebrow"
          :title="t.vtc.offersTitle"
          :intro="t.vtc.offersIntro"
        />
        <div class="mt-12 grid items-start gap-6 tab:grid-cols-3">
          <div
            v-for="(o, i) in t.vtc.offers"
            :key="i"
            v-reveal="i * 90"
            class="group relative flex flex-col rounded-xl border bg-nova-surface p-7 transition-all duration-nova ease-nova hover:-translate-y-2 hover:shadow-nova-lg"
            :class="o.featured ? 'border-nova-lime shadow-nova-md tab:-translate-y-3 tab:scale-[1.03] ring-1 ring-nova-lime/40' : 'border-line shadow-nova-xs hover:border-nova-teal-300'"
          >
            <span
              v-if="o.featured"
              class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-nova-lime px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#042b16]"
            >{{ t.vtc.recommended }}</span>
            <h3 class="font-display text-2xl font-semibold tracking-tight text-fg-1">{{ o.name }}</h3>
            <p class="mt-1.5 min-h-[40px] text-[13px] leading-snug text-fg-3">{{ o.pitch }}</p>
            <div class="my-5 flex items-end gap-1.5">
              <span class="font-display text-[44px] font-semibold leading-none text-nova-navy">{{ t.vtc.priceInEuros(o.price) }}</span>
              <span class="mb-1.5 text-[12px] text-fg-3">{{ t.vtc.taxIncluded }}</span>
            </div>
            <ul class="m-0 mb-7 flex flex-col gap-2.5 p-0">
              <li v-for="f in o.features" :key="f" class="flex items-start gap-2.5 text-[13.5px] leading-snug text-fg-2">
                <span class="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-nova-lime/20 text-nova-teal">
                  <NIcon name="check" :size="12" :stroke-width="2.5" />
                </span>
                {{ f }}
              </li>
            </ul>
            <NButton
              :variant="o.featured ? 'accent' : 'ghost'"
              icon="arrow-right"
              to="/contact"
              block
              class="mt-auto"
            >{{ t.vtc.chooseOffer }}</NButton>
          </div>
        </div>
      </NContainer>
    </section>

    <!-- ─── ÉTAPES ───────────────────────────────────────────────────────── -->
    <section class="bg-nova-paper py-16 tab:py-24">
      <NContainer>
        <NSectionHeader
          :eyebrow="t.vtc.stepsEyebrow"
          :title="t.vtc.stepsTitle"
        />
        <div class="mt-12 grid gap-[18px] tab:grid-cols-4">
          <div
            v-for="(s, i) in t.vtc.steps"
            :key="s.n"
            v-reveal="i * 80"
            class="group relative rounded-lg border border-line bg-nova-surface p-7 transition-all duration-nova ease-nova hover:-translate-y-1.5 hover:border-nova-teal-300 hover:shadow-nova-md"
          >
            <div class="grid h-11 w-11 place-items-center rounded-full bg-nova-navy font-display text-lg font-semibold text-nova-lime transition-transform duration-nova group-hover:scale-110">{{ s.n }}</div>
            <h3 class="mb-2 mt-4 font-sans text-base font-semibold tracking-tight text-fg-1">{{ s.title }}</h3>
            <p class="m-0 text-[13px] leading-relaxed text-fg-3">{{ s.text }}</p>
          </div>
        </div>
      </NContainer>
    </section>

    <!-- ─── TÉMOIGNAGES ──────────────────────────────────────────────────── -->
    <section class="bg-nova-fog py-16 tab:py-24">
      <NContainer>
        <NSectionHeader align="center" :eyebrow="t.vtc.testimonialsEyebrow" :title="t.vtc.testimonialsTitle" />
        <div class="mt-12 grid gap-[18px] tab:grid-cols-3">
          <figure
            v-for="(testimonial, i) in t.vtc.testimonials"
            :key="testimonial.name"
            v-reveal:scale="i * 90"
            class="group flex flex-col rounded-lg border border-line bg-nova-surface p-7 shadow-nova-xs transition-all duration-nova ease-nova hover:-translate-y-1.5 hover:shadow-nova-lg"
          >
            <div class="mb-3 flex gap-0.5 text-nova-lime">
              <NIcon v-for="n in 5" :key="n" name="star" :size="16" class="transition-transform duration-nova" :style="{ transitionDelay: n * 30 + 'ms' }" />
            </div>
            <blockquote class="m-0 flex-1 text-[15px] leading-relaxed text-fg-1">{{ t.partners.quote(testimonial.text) }}</blockquote>
            <figcaption class="mt-5 flex items-center gap-3">
              <span class="grid h-10 w-10 place-items-center rounded-full bg-nova-navy font-display font-semibold text-nova-lime">{{ testimonial.name.charAt(0) }}</span>
              <span>
                <span class="block text-[14px] font-semibold text-fg-1">{{ testimonial.name }}</span>
                <span class="block text-[12px] text-fg-3">{{ testimonial.city }}</span>
              </span>
            </figcaption>
          </figure>
        </div>
      </NContainer>
    </section>

    <!-- ─── FAQ (accordéon dynamique) ────────────────────────────────────── -->
    <section class="bg-nova-paper py-16 tab:py-24">
      <NContainer>
        <div class="mx-auto max-w-[760px]">
          <NSectionHeader align="center" :eyebrow="t.vtc.faqEyebrow" :title="t.vtc.faqTitle" />
          <div class="mt-10 flex flex-col gap-3">
            <div
              v-for="(item, i) in t.vtc.faq"
              :key="i"
              v-reveal="i * 50"
              class="overflow-hidden rounded-lg border border-line bg-nova-surface transition-colors duration-nova"
              :class="openFaq === i ? 'border-nova-teal-300 shadow-nova-sm' : 'hover:border-line-strong'"
            >
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                @click="toggleFaq(i)"
              >
                <span class="font-sans text-[15px] font-semibold text-fg-1">{{ item.q }}</span>
                <NIcon
                  name="chevron-down"
                  :size="20"
                  class="shrink-0 text-nova-teal transition-transform duration-nova ease-nova"
                  :class="openFaq === i && 'rotate-180'"
                />
              </button>
              <!-- Tailwind-only smooth height: grid-rows 0fr → 1fr -->
              <div
                class="grid transition-[grid-template-rows] duration-nova ease-nova"
                :class="openFaq === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'"
              >
                <div class="overflow-hidden">
                  <p class="m-0 px-6 pb-5 text-[14px] leading-relaxed text-fg-2">{{ item.a }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </NContainer>
    </section>

    <!-- ─── CTA + FORMULAIRE ─────────────────────────────────────────────── -->
    <section class="relative overflow-hidden bg-gradient-to-br from-nova-navy-900 to-nova-teal-deep py-16 tab:py-24">
      <NContainer>
        <div class="grid items-center gap-12 desk:grid-cols-2">
          <div v-reveal:left>
            <NEyebrow on-dark class="mb-4">{{ t.vtc.contactEyebrow }}</NEyebrow>
            <h2 class="m-0 max-w-[460px] font-display text-[clamp(30px,4vw,46px)] font-semibold leading-[1.06] tracking-tight text-white">
              {{ t.vtc.contactTitle }}
            </h2>
            <p class="mt-5 max-w-[440px] text-[16px] leading-relaxed text-fg-on-dark-2">
              {{ t.vtc.contactText }}
            </p>
            <div class="mt-7 flex flex-wrap gap-4 text-fg-on-dark-2">
              <span class="flex items-center gap-2 text-[14px]"><NIcon name="phone" :size="16" class="text-nova-lime" /> {{ t.vtc.reply24h }}</span>
              <span class="flex items-center gap-2 text-[14px]"><NIcon name="shield-check" :size="16" class="text-nova-lime" /> {{ t.vtc.noCommitment }}</span>
            </div>
          </div>

          <form
            v-reveal:right="80"
            class="rounded-xl border border-white/10 bg-nova-surface p-7 shadow-nova-lg"
            @submit.prevent
          >
            <h3 class="mb-5 font-display text-xl font-semibold text-fg-1">{{ t.vtc.formTitle }}</h3>
            <div class="grid gap-4 tab:grid-cols-2">
              <NField v-model="form.prenom" :label="t.vtc.form.firstName" :placeholder="t.vtc.form.firstNamePlaceholder" />
              <NField v-model="form.nom" :label="t.vtc.form.lastName" :placeholder="t.vtc.form.lastNamePlaceholder" />
              <NField v-model="form.tel" :label="t.vtc.form.phone" type="tel" :placeholder="t.vtc.form.phonePlaceholder" />
              <NField v-model="form.email" :label="t.vtc.form.email" type="email" :placeholder="t.vtc.form.emailPlaceholder" />
            </div>
            <div class="mt-4">
              <NField v-model="form.zone" :label="t.vtc.form.zone" :placeholder="t.vtc.form.zonePlaceholder" />
            </div>
            <div class="mt-4">
              <label class="text-[11px] font-semibold uppercase tracking-wider text-fg-2">{{ t.vtc.form.project }}</label>
              <textarea
                v-model="form.message"
                rows="3"
                :placeholder="t.vtc.form.projectPlaceholder"
                class="mt-2 w-full resize-none rounded-sm border border-line-strong bg-nova-paper px-3.5 py-3 font-sans text-sm text-fg-1 outline-none transition-[border-color,box-shadow,background] duration-nova focus:border-nova-lime focus:bg-nova-surface focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)]"
              ></textarea>
            </div>
            <NButton variant="accent" icon="arrow-right" block class="mt-6">{{ t.vtc.form.submit }}</NButton>
            <p class="mt-3 mb-0 text-center text-[12px] text-fg-3">{{ t.vtc.form.responseTime }}</p>
          </form>
        </div>
      </NContainer>
    </section>

    <CtaBand />
  </div>
</template>
