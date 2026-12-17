<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSiteAudience } from '@/composables/useSiteAudience'
import { AUDIENCE_PERIODS, type AudiencePeriod, fillDailyGaps, rankPages, trendPercent } from '@/lib/audience'
import NIcon from '@/components/base/NIcon.vue'

const TOP_PAGES_SHOWN = 8
const POSTHOG_WEB_ANALYTICS_URL = 'https://us.posthog.com/project/724817/web'

const { audience, loading, error, load } = useSiteAudience()

const period = ref<AudiencePeriod>(30)
watch(period, load, { immediate: true })

const days = computed(() => (audience.value ? fillDailyGaps(audience.value.daily, audience.value.days, new Date()) : []))
const busiestDayVisitors = computed(() => Math.max(1, ...days.value.map((day) => day.visitors)))
const topPages = computed(() => (audience.value ? rankPages(audience.value.pages, TOP_PAGES_SHOWN) : []))
const hasVisits = computed(() => (audience.value?.totals.pageviews ?? 0) > 0)

const kpis = computed(() => {
  if (!audience.value) return []
  const { visitors, pageviews, sessions, previousVisitors, previousPageviews } = audience.value.totals
  return [
    { label: 'Visiteurs uniques', value: visitors, trend: trendPercent(visitors, previousVisitors) },
    { label: 'Pages vues', value: pageviews, trend: trendPercent(pageviews, previousPageviews) },
    { label: 'Visites', value: sessions, trend: null },
  ]
})

const hoveredIndex = ref<number | null>(null)
const hoveredDay = computed(() => (hoveredIndex.value === null ? null : days.value[hoveredIndex.value]))
const tooltipLeft = computed(() => `${(((hoveredIndex.value ?? 0) + 0.5) / days.value.length) * 100}%`)

const axisDays = computed(() => {
  const list = days.value
  return list.length ? [list[0], list[Math.floor(list.length / 2)], list[list.length - 1]] : []
})

const numberFormat = new Intl.NumberFormat('fr-FR')
const formatNumber = (value: number) => numberFormat.format(value)
const formatCount = (count: number, singular: string, plural = `${singular}s`) =>
  `${formatNumber(count)} ${count > 1 ? plural : singular}`
const formatShare =(share: number) => `${Math.round(share * 100)} %`
const formatTrend = (trend: number) => `${trend > 0 ? '+' : ''}${trend} %`

const dayFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const formatDay = (day: string) => dayFormat.format(new Date(`${day}T00:00:00Z`))

const barHeight = (visitors: number) => `${(visitors / busiestDayVisitors.value) * 100}%`
const barWidth = (pageviews: number) => `${(pageviews / (topPages.value[0]?.pageviews || 1)) * 100}%`
</script>

<template>
  <section class="bg-nova-surface border border-line rounded-lg p-5 tab:p-6 mb-7 max-w-[980px]" aria-labelledby="audience-title">
    <div class="flex flex-wrap items-start justify-between gap-3 mb-5">
      <div>
        <h2 id="audience-title" class="font-display text-[20px] font-semibold m-0 text-fg-1">Audience du site</h2>
        <p class="text-[12.5px] text-fg-3 m-0 mt-0.5">Site public, hors visites du tableau de bord. Mis à jour toutes les heures.</p>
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
          {{ option }} j
        </button>
      </div>
    </div>

    <div v-if="error" class="rounded-md bg-nova-fog p-4 text-[13px]">
      <p class="text-err m-0 mb-2">{{ error }}</p>
      <button type="button" class="text-nova-teal font-semibold text-[13px] inline-flex items-center gap-1.5" @click="load(period)">
        <NIcon name="refresh-cw" :size="14" /> Réessayer
      </button>
    </div>

    <div v-else-if="!audience" class="grid gap-4 animate-pulse" aria-busy="true" aria-label="Chargement des statistiques">
      <div class="grid grid-cols-3 gap-3">
        <div v-for="n in 3" :key="n" class="h-[78px] rounded-md bg-nova-fog" />
      </div>
      <div class="h-[150px] rounded-md bg-nova-fog" />
    </div>

    <div v-else :class="{ 'opacity-60 transition-opacity': loading }" :aria-busy="loading">
      <dl class="grid grid-cols-3 gap-3 m-0 mb-6">
        <div v-for="kpi in kpis" :key="kpi.label" class="rounded-md bg-nova-fog px-4 py-3">
          <dt class="text-[12px] font-semibold text-fg-3">{{ kpi.label }}</dt>
          <dd class="m-0 mt-1 font-display text-[26px] font-semibold text-fg-1 tabular-nums leading-tight">
            {{ formatNumber(kpi.value) }}
          </dd>
          <dd v-if="kpi.trend !== null" class="m-0 text-[12px] text-fg-3 tabular-nums">
            <span class="font-semibold text-fg-2">{{ formatTrend(kpi.trend) }}</span> vs {{ audience.days }} j précédents
          </dd>
        </div>
      </dl>

      <p v-if="!hasVisits" class="text-fg-3 text-center py-8 m-0">Aucune visite sur cette période.</p>

      <template v-else>
        <h3 class="text-[13px] font-semibold text-fg-2 m-0 mb-2">Visiteurs par jour</h3>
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
            {{ formatCount(hoveredDay.visitors, 'visiteur') }} · {{ formatCount(hoveredDay.pageviews, 'page vue', 'pages vues') }}
          </div>
        </div>
        <div class="flex justify-between text-[11.5px] text-fg-3 mb-6 tabular-nums" aria-hidden="true">
          <span v-for="day in axisDays" :key="day.day">{{ formatDay(day.day) }}</span>
        </div>
        <table class="sr-only">
          <caption>Visiteurs et pages vues par jour</caption>
          <thead><tr><th>Jour</th><th>Visiteurs</th><th>Pages vues</th></tr></thead>
          <tbody>
            <tr v-for="day in days" :key="day.day">
              <td>{{ formatDay(day.day) }}</td><td>{{ day.visitors }}</td><td>{{ day.pageviews }}</td>
            </tr>
          </tbody>
        </table>

        <h3 class="text-[13px] font-semibold text-fg-2 m-0 mb-2">Pages les plus visitées</h3>
        <table class="w-full text-[13px] border-collapse">
          <thead class="sr-only">
            <tr><th>Page</th><th>Pages vues</th><th class="hidden tab:table-cell">Visiteurs</th></tr>
          </thead>
          <tbody>
            <tr v-for="page in topPages" :key="page.path" class="border-b border-line last:border-b-0">
              <td class="py-2.5 pr-3">
                <div class="font-semibold text-fg-1">{{ page.label }}</div>
                <div class="text-[11.5px] text-fg-3 font-mono truncate max-w-[420px]">{{ page.path }}</div>
                <div class="mt-1.5 h-[6px] rounded-full bg-nova-fog overflow-hidden">
                  <div class="h-full rounded-full bg-nova-teal dark:bg-nova-teal-300" :style="{ width: barWidth(page.pageviews) }" />
                </div>
              </td>
              <td class="py-2.5 pl-3 text-right align-top tabular-nums whitespace-nowrap">
                <span class="font-semibold text-fg-1">{{ formatCount(page.pageviews, 'vue') }}</span>
                <span class="text-fg-3"> · {{ formatShare(page.share) }}</span>
              </td>
              <td class="hidden tab:table-cell py-2.5 pl-3 text-right align-top tabular-nums whitespace-nowrap text-fg-2">
                {{ formatCount(page.visitors, 'visiteur') }}
              </td>
            </tr>
          </tbody>
        </table>
      </template>

      <a
        :href="POSTHOG_WEB_ANALYTICS_URL"
        target="_blank"
        rel="noopener"
        class="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-nova-teal no-underline hover:underline"
      >
        Voir le détail dans PostHog <NIcon name="arrow-up-right" :size="14" />
      </a>
    </div>
  </section>
</template>
