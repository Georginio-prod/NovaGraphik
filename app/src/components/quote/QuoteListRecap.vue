<script setup lang="ts">
import { deadlineLabel, lineLabel, type Deadline, type QuoteLine } from '@/lib/quote'
import NIcon from '@/components/base/NIcon.vue'
import { useI18n } from '@/i18n'

// The list brought from the pricing page's calculator, as attached to the quote
// request. Prices are only shown on the pricing page.
defineProps<{ lines: QuoteLine[]; deadline: Deadline }>()
defineEmits<{ edit: [] }>()

const { t } = useI18n()
</script>

<template>
  <section class="rounded-md border border-line bg-nova-fog p-4 tab:p-5 flex flex-col gap-3" :aria-label="t.quote.listTitle">
    <div class="flex items-center justify-between gap-3">
      <h3 class="m-0 text-[13px] font-semibold text-fg-1">{{ t.quote.listTitle }}</h3>
      <button
        type="button"
        class="shrink-0 p-0 py-1 border-0 bg-transparent text-[13px] font-semibold text-nova-teal dark:text-nova-teal-300 underline underline-offset-4 cursor-pointer"
        @click="$emit('edit')"
      >{{ t.quote.editList }}</button>
    </div>
    <ul class="list-none m-0 p-0 flex flex-col gap-2 text-[14px] text-fg-1">
      <li v-for="line in lines" :key="line.name" class="flex items-start gap-2.5">
        <NIcon name="check" :size="16" class="mt-0.5 shrink-0 text-nova-teal dark:text-nova-teal-300" />
        <span class="min-w-0 break-words">{{ lineLabel(line) }}</span>
      </li>
    </ul>
    <p class="m-0 text-[13px] text-fg-2">{{ t.quote.deadline }} {{ deadlineLabel(deadline) }}</p>
    <p class="m-0 text-[12.5px] text-fg-3">{{ t.quote.listHint }}</p>
  </section>
</template>
