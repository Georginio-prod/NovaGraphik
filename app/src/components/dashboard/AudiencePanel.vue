<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSiteAudience } from '@/composables/useSiteAudience'
import {
  AUDIENCE_PERIODS,
  type AudiencePeriod,
  describeTrend,
  fillDailyGaps,
  fillHourlyGaps,
  ONE_DAY,
  PERIOD_WORDS,
  rankCountries,
  rankPages,
  trendPercent,
} from '@/lib/audience'
import NIcon from '@/components/base/NIcon.vue'
import AudienceTimeline, { type TimelineBar } from '@/components/dashboard/AudienceTimeline.vue'

const TOP_PAGES_SHOWN = 6
const TOP_COUNTRIES_SHOWN = 6
const POSTHOG_WEB_ANALYTICS_URL = 'https://us.posthog.com/project/724817/web'
const flagUrl = (code: string) => `https://flagcdn.com/${code}.svg`

const { audience, loading, error, load } = useSiteAudience()

const period = ref<AudiencePeriod>(30)
watch(period, load, { immediate: true })

const words = computed(() => PERIOD_WORDS[audience.value?.days ?? period.value])
const isOneDay = computed(() => audience.value?.days === ONE_DAY)

const timeline = computed<TimelineBar[]>(() => {
  if (!audience.value) return []
  const now = new Date()
  if (isOneDay.value) {
    return fillHourlyGaps(audience.value.hourly, now).map(({ hour, visitors, pageviews }) => ({
      key: hour,
      axisLabel: hourFormat.format(new Date(hour)),
      longLabel: longHourFormat.format(new Date(hour)),
      visitors,
      pageviews,
    }))
  }
  return fillDailyGaps(audience.value.daily, audience.value.days, now).map(({ day, visitors, pageviews }) => ({
    key: day,
    axisLabel: dayFormat.format(utcDay(day)),
    longLabel: longDayFormat.format(utcDay(day)),
    visitors,
    pageviews,
  }))
})
const topPages = computed(() => (audience.value ? rankPages(audience.value.pages, TOP_PAGES_SHOWN) : []))
const topCountries = computed(() => (audience.value ? rankCountries(audience.value.countries, TOP_COUNTRIES_SHOWN) : []))
// « Autres pays » can outnumber the first country.
const largestCountryVisitors = computed(() => Math.max(0, ...topCountries.value.map((country) => country.visitors)))
const mainCountry = computed(() => topCountries.value.find((country) => country.code !== null))
const hasVisits = computed(() => (audience.value?.totals.pageviews ?? 0) > 0)

const pagesPerVisit = computed(() => {
  const { pageviews = 0, sessions = 0 } = audience.value?.totals ?? {}
  return sessions ? pageviews / sessions : 0
})

const kpis = computed(() => {
  if (!audience.value) return []
  const { visitors, pageviews, sessions, previousVisitors, previousPageviews } = audience.value.totals
  return [
    {
      label: 'Personnes venues',
      value: visitors,
      hint: 'Chaque personne compte une seule fois, même si elle revient.',
      trend: trendOf(visitors, previousVisitors),
    },
    {
      label: 'Pages regardées',
      value: pageviews,
      hint: 'Chaque page ouverte compte, même revue plusieurs fois.',
      trend: trendOf(pageviews, previousPageviews),
    },
    {
      label: 'Visites',
      value: sessions,
      hint: `Un passage sur le site. En moyenne ${formatDecimal(pagesPerVisit.value)} pages par visite.`,
      trend: null,
    },
  ]
})

const TREND_ARROWS = { up: '↑', down: '↓', flat: '=' } as const

function trendOf(current: number, previous: number) {
  const text = describeTrend(current, previous)
  if (text === null) return null
  const percent = trendPercent(current, previous) ?? 0
  const arrow = percent > 0 ? TREND_ARROWS.up : percent < 0 ? TREND_ARROWS.down : TREND_ARROWS.flat
  return { arrow, text }
}

const numberFormat = new Intl.NumberFormat('fr-FR')
const decimalFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const formatNumber = (value: number) => numberFormat.format(value)
const formatDecimal = (value: number) => decimalFormat.format(value)
const formatCount = (count: number, singular: string, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count > 1 ? plural : singular}`
const formatShare = (share: number) => `${Math.round(share * 100)} %`

// Lomé is on UTC: the hours shown are the agency's local hours.
const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const hourFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', timeZone: 'UTC' })
const longHourFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', timeZone: 'UTC' })
const utcDay = (day: string) => new Date(`${day}T00:00:00Z`)

const relativeWidth = (value: number, largest: number) => `${(value / (largest || 1)) * 100}%`
</script>

<template>
  <section class="bg-nova-surface border border-line rounded-lg p-5 tab:p-6 mb-7 max-w-[1080px]" aria-labelledby="audience-title">
    <div class="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div>
        <h2 id="audience-title" class="font-display text-[22px] font-semibold m-0 text-fg-1">Audience du site</h2>
        <p class="text-[12.5px] text-fg-3 m-0 mt-0.5 max-w-[520px]">
          Qui vient sur le site public, sans compter vos passages sur le tableau de bord. Chiffres mis à jour toutes les heures.
        </p>
      </div>
      <div class="flex gap-1.5" role="group" aria-label="Période">
        <button
          v-for="option in AUDIENCE_PERIODS"
          :key="option"
          type="button"
          class="rounded-sm border px-3 py-1.5 text-[12.5px] font-semibold transition-[border-color,background,color] duration-nova"
          :class="period === option ? 'bg-nova-navy text-white border-nova-navy' : 'bg-nova-surface text-fg-2 border-line-strong hover:border-nova-navy'"
          :aria-pressed="period === option"
          @click="period = option"
        >
          {{ PERIOD_WORDS[option].button }}
        </button>
      </div>
    </div>

    <div v-if="error" class="rounded-md bg-nova-fog p-4 text-[13px]">
      <p class="text-err m-0 mb-2">{{ error }}</p>
      <button type="button" class="text-nova-teal dark:text-nova-teal-300 font-semibold text-[13px] inline-flex items-center gap-1.5" @click="load(period)">
        <NIcon name="refresh-cw" :size="14" /> Réessayer
      </button>
    </div>

    <div v-else-if="!audience" class="grid gap-4 animate-pulse" aria-busy="true" aria-label="Chargement des statistiques">
      <div class="h-[64px] rounded-md bg-nova-fog" />
      <div class="grid grid-cols-1 tab:grid-cols-3 gap-3">
        <div v-for="n in 3" :key="n" class="h-[120px] rounded-md bg-nova-fog" />
      </div>
      <div class="h-[150px] rounded-md bg-nova-fog" />
    </div>

    <div v-else :class="{ 'opacity-60 transition-opacity': loading }" :aria-busy="loading">
      <p v-if="!hasVisits" class="text-fg-3 text-center py-8 m-0">{{ words.during }}, personne n'est venu sur le site.</p>

      <template v-else>
        <p class="rounded-md bg-nova-fog border-l-4 border-nova-teal px-4 py-3.5 m-0 mb-5 text-[14.5px] leading-relaxed text-fg-2">
          <strong class="text-fg-1">{{ words.during }}</strong>,
          <strong class="text-fg-1">{{ formatCount(audience.totals.visitors, 'personne') }}</strong>
          {{ audience.totals.visitors > 1 ? 'sont venues' : 'est venue' }} sur le site et
          {{ audience.totals.visitors > 1 ? 'ont' : 'a' }} regardé
          <strong class="text-fg-1">{{ formatCount(audience.totals.pageviews, 'page') }}</strong>.
          <template v-if="topPages[0]">
            La page la plus regardée est <strong class="text-fg-1">{{ topPages[0].label }}</strong>.
          </template>
          <template v-if="mainCountry">
            Premier pays des visiteurs : <strong class="text-fg-1">{{ mainCountry.name }}</strong>
            ({{ formatShare(mainCountry.share) }}).
          </template>
        </p>

        <dl class="grid grid-cols-1 tab:grid-cols-3 gap-3 m-0 mb-7">
          <div v-for="kpi in kpis" :key="kpi.label" class="rounded-md border border-line px-4 py-3.5">
            <dt class="text-[13px] font-semibold text-fg-2">{{ kpi.label }}</dt>
            <dd class="m-0 mt-1 font-display text-[30px] font-semibold text-fg-1 tabular-nums leading-tight">
              {{ formatNumber(kpi.value) }}
            </dd>
            <dd v-if="kpi.trend" class="m-0 mt-1 text-[12.5px] text-fg-2">
              <span aria-hidden="true" class="font-bold">{{ kpi.trend.arrow }}</span>
              <strong>{{ kpi.trend.text }}</strong> que {{ words.before }}
            </dd>
            <dd class="m-0 mt-1.5 text-[12px] leading-snug text-fg-3">{{ kpi.hint }}</dd>
          </div>
        </dl>

        <AudienceTimeline
          class="mb-7"
          :title="isOneDay ? 'Personnes venues chaque heure' : 'Personnes venues chaque jour'"
          :peak-label="isOneDay ? 'Heure la plus active' : 'Jour le plus actif'"
          :bars="timeline"
        />

        <div class="grid gap-7 desk:grid-cols-2">
          <div>
            <h3 class="text-[14px] font-semibold text-fg-1 m-0">Les pages les plus regardées</h3>
            <p class="text-[12px] text-fg-3 m-0 mt-0.5 mb-3">Ce qui intéresse le plus les visiteurs.</p>
            <ol class="list-none m-0 p-0 grid gap-3">
              <li v-for="page in topPages" :key="page.path">
                <div class="flex items-baseline justify-between gap-3 text-[13px]">
                  <span class="font-semibold text-fg-1 truncate" :title="page.path">{{ page.label }}</span>
                  <span class="shrink-0 tabular-nums text-fg-2">
                    <strong class="text-fg-1">{{ formatCount(page.pageviews, 'vue') }}</strong>
                    <span class="text-fg-3"> · {{ formatCount(page.visitors, 'personne') }}</span>
                  </span>
                </div>
                <div class="mt-1.5 h-[6px] rounded-full bg-nova-fog overflow-hidden">
                  <div
                    class="h-full rounded-full bg-nova-teal dark:bg-nova-teal-300"
                    :style="{ width: relativeWidth(page.pageviews, topPages[0].pageviews) }"
                  />
                </div>
              </li>
            </ol>
          </div>

          <div>
            <h3 class="text-[14px] font-semibold text-fg-1 m-0">D'où viennent les visiteurs</h3>
            <p class="text-[12px] text-fg-3 m-0 mt-0.5 mb-3">Pays de connexion de chaque personne.</p>
            <ol class="list-none m-0 p-0 grid gap-3">
              <li v-for="country in topCountries" :key="country.name">
                <div class="flex items-center justify-between gap-3 text-[13px]">
                  <span class="flex items-center gap-2 min-w-0">
                    <img
                      v-if="country.code"
                      :src="flagUrl(country.code)"
                      alt=""
                      width="20"
                      height="15"
                      loading="lazy"
                      class="w-5 h-[15px] rounded-[2px] object-cover shrink-0 border border-line"
                    />
                    <NIcon v-else name="globe" :size="16" class="text-fg-3 shrink-0" />
                    <span class="font-semibold text-fg-1 truncate">{{ country.name }}</span>
                  </span>
                  <span class="shrink-0 tabular-nums text-fg-2">
                    <strong class="text-fg-1">{{ formatCount(country.visitors, 'personne') }}</strong>
                    <span class="text-fg-3"> · {{ formatShare(country.share) }}</span>
                  </span>
                </div>
                <div class="mt-1.5 h-[6px] rounded-full bg-nova-fog overflow-hidden">
                  <div
                    class="h-full rounded-full bg-nova-teal dark:bg-nova-teal-300"
                    :style="{ width: relativeWidth(country.visitors, largestCountryVisitors) }"
                  />
                </div>
              </li>
            </ol>
          </div>
        </div>
      </template>

      <a
        :href="POSTHOG_WEB_ANALYTICS_URL"
        target="_blank"
        rel="noopener"
        class="mt-6 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-nova-teal dark:text-nova-teal-300 no-underline hover:underline"
      >
        Voir le détail dans PostHog <NIcon name="arrow-up-right" :size="14" />
      </a>
    </div>
  </section>
</template>
