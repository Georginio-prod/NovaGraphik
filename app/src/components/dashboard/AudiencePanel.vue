<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSiteAudience } from '@/composables/useSiteAudience'
import {
  AUDIENCE_PERIODS,
  type AudiencePeriod,
  describeTrend,
  fillDailyGaps,
  rankCountries,
  rankPages,
  trendPercent,
} from '@/lib/audience'
import NIcon from '@/components/base/NIcon.vue'

const TOP_PAGES_SHOWN = 6
const TOP_COUNTRIES_SHOWN = 6
const POSTHOG_WEB_ANALYTICS_URL = 'https://us.posthog.com/project/724817/web'
const flagUrl = (code: string) => `https://flagcdn.com/${code}.svg`

const { audience, loading, error, load } = useSiteAudience()

const period = ref<AudiencePeriod>(30)
watch(period, load, { immediate: true })

const days = computed(() => (audience.value ? fillDailyGaps(audience.value.daily, audience.value.days, new Date()) : []))
const busiestDay = computed(() => days.value.reduce((best, day) => (day.visitors > best.visitors ? day : best), days.value[0]))
const busiestDayVisitors = computed(() => Math.max(1, busiestDay.value?.visitors ?? 0))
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

const hoveredIndex = ref<number | null>(null)
const hoveredDay = computed(() => (hoveredIndex.value === null ? null : days.value[hoveredIndex.value]))
const tooltipLeft = computed(() => `${(((hoveredIndex.value ?? 0) + 0.5) / days.value.length) * 100}%`)

const axisDays = computed(() => {
  const list = days.value
  return list.length ? [list[0], list[Math.floor(list.length / 2)], list[list.length - 1]] : []
})

const numberFormat = new Intl.NumberFormat('fr-FR')
const decimalFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const formatNumber = (value: number) => numberFormat.format(value)
const formatDecimal = (value: number) => decimalFormat.format(value)
const formatCount = (count: number, singular: string, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count > 1 ? plural : singular}`
const formatShare = (share: number) => `${Math.round(share * 100)} %`

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const longDayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const formatDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`))
const formatLongDay = (day: string) => longDayFormat.format(new Date(`${day}T00:00:00Z`))

const barHeight = (visitors: number) => `${(visitors / busiestDayVisitors.value) * 100}%`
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
          {{ option }} jours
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
      <p v-if="!hasVisits" class="text-fg-3 text-center py-8 m-0">Personne n'est venu sur le site pendant ces {{ audience.days }} jours.</p>

      <template v-else>
        <p class="rounded-md bg-nova-fog border-l-4 border-nova-teal px-4 py-3.5 m-0 mb-5 text-[14.5px] leading-relaxed text-fg-2">
          Ces <strong class="text-fg-1">{{ audience.days }} derniers jours</strong>,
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
              <strong>{{ kpi.trend.text }}</strong> que les {{ audience.days }} jours d'avant
            </dd>
            <dd class="m-0 mt-1.5 text-[12px] leading-snug text-fg-3">{{ kpi.hint }}</dd>
          </div>
        </dl>

        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-2">
          <h3 class="text-[14px] font-semibold text-fg-1 m-0">Personnes venues chaque jour</h3>
          <p v-if="busiestDay?.visitors" class="text-[12.5px] text-fg-3 m-0">
            Jour le plus actif : <strong class="text-fg-2">{{ formatLongDay(busiestDay.day) }}</strong>,
            {{ formatCount(busiestDay.visitors, 'personne') }}
          </p>
        </div>
        <div class="relative mb-1" @mouseleave="hoveredIndex = null">
          <div class="flex items-end h-[130px] gap-[2px] border-b border-line" aria-hidden="true">
            <div
              v-for="(day, index) in days"
              :key="day.day"
              class="flex-1 h-full flex items-end"
              @mouseenter="hoveredIndex = index"
            >
              <div
                class="w-full rounded-t-[4px] bg-nova-teal dark:bg-nova-teal-300 transition-opacity duration-nova"
                :class="{ 'opacity-50': hoveredIndex !== null && hoveredIndex !== index }"
                :style="{ height: barHeight(day.visitors), minHeight: day.visitors ? '2px' : '0' }"
              />
            </div>
          </div>
          <div
            v-if="hoveredDay"
            class="absolute bottom-full mb-1 -translate-x-1/2 pointer-events-none whitespace-nowrap rounded-sm bg-nova-navy text-white text-[12px] px-2.5 py-1.5 shadow-nova-sm"
            :style="{ left: tooltipLeft }"
          >
            <strong>{{ formatDay(hoveredDay.day) }}</strong> ·
            {{ formatCount(hoveredDay.visitors, 'personne') }} · {{ formatCount(hoveredDay.pageviews, 'page vue', 'pages vues') }}
          </div>
        </div>
        <div class="flex justify-between text-[11.5px] text-fg-3 mb-7 tabular-nums" aria-hidden="true">
          <span v-for="day in axisDays" :key="day.day">{{ formatDay(day.day) }}</span>
        </div>
        <table class="sr-only">
          <caption>Personnes venues et pages regardées chaque jour</caption>
          <thead><tr><th>Jour</th><th>Personnes</th><th>Pages regardées</th></tr></thead>
          <tbody>
            <tr v-for="day in days" :key="day.day">
              <td>{{ formatDay(day.day) }}</td><td>{{ day.visitors }}</td><td>{{ day.pageviews }}</td>
            </tr>
          </tbody>
        </table>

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
