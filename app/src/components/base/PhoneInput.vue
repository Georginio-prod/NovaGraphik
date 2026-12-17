<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { localeTag, useI18n } from '@/i18n'

interface Country {
  /** ISO 3166 region codes sharing the dial code. */
  regions: string[]
  dial: string
  example: string
}

// Phone field with an international dialing-code selector (Togo by default).
// v-model exposes the full number, e.g. "+228 90 12 34 56" (empty until a local
// number is typed, so `required` validation behaves correctly).
defineProps<{ label?: string; error?: string; placeholder?: string }>()
const model = defineModel<string>()

// Dialing codes, with a local-format example (hints the digit count). Country
// names come from Intl in the site's language; +1 covers the US and Canada.
const COUNTRIES: Country[] = [
  { regions: ['TG'], dial: '+228', example: '90 12 34 56' },
  { regions: ['BJ'], dial: '+229', example: '90 12 34 56' },
  { regions: ['CI'], dial: '+225', example: '01 23 45 67 89' },
  { regions: ['BF'], dial: '+226', example: '70 12 34 56' },
  { regions: ['GH'], dial: '+233', example: '24 123 4567' },
  { regions: ['NG'], dial: '+234', example: '802 123 4567' },
  { regions: ['SN'], dial: '+221', example: '77 123 45 67' },
  { regions: ['ML'], dial: '+223', example: '70 12 34 56' },
  { regions: ['NE'], dial: '+227', example: '90 12 34 56' },
  { regions: ['GN'], dial: '+224', example: '620 12 34 56' },
  { regions: ['CM'], dial: '+237', example: '6 71 23 45 67' },
  { regions: ['GA'], dial: '+241', example: '06 03 12 34' },
  { regions: ['CG'], dial: '+242', example: '06 123 4567' },
  { regions: ['CD'], dial: '+243', example: '81 234 5678' },
  { regions: ['CF'], dial: '+236', example: '70 12 34 56' },
  { regions: ['TD'], dial: '+235', example: '63 12 34 56' },
  { regions: ['MR'], dial: '+222', example: '22 12 34 56' },
  { regions: ['GM'], dial: '+220', example: '301 2345' },
  { regions: ['SL'], dial: '+232', example: '25 123456' },
  { regions: ['LR'], dial: '+231', example: '77 012 3456' },
  { regions: ['CV'], dial: '+238', example: '991 12 34' },
  { regions: ['GW'], dial: '+245', example: '955 012 345' },
  { regions: ['MA'], dial: '+212', example: '6 12 34 56 78' },
  { regions: ['DZ'], dial: '+213', example: '551 23 45 67' },
  { regions: ['TN'], dial: '+216', example: '20 123 456' },
  { regions: ['LY'], dial: '+218', example: '91 234 5678' },
  { regions: ['EG'], dial: '+20', example: '100 123 4567' },
  { regions: ['ZA'], dial: '+27', example: '71 123 4567' },
  { regions: ['KE'], dial: '+254', example: '712 123456' },
  { regions: ['RW'], dial: '+250', example: '72 123 4567' },
  { regions: ['FR'], dial: '+33', example: '6 12 34 56 78' },
  { regions: ['BE'], dial: '+32', example: '470 12 34 56' },
  { regions: ['CH'], dial: '+41', example: '78 123 45 67' },
  { regions: ['DE'], dial: '+49', example: '151 2345 6789' },
  { regions: ['ES'], dial: '+34', example: '612 34 56 78' },
  { regions: ['IT'], dial: '+39', example: '312 345 6789' },
  { regions: ['PT'], dial: '+351', example: '912 345 678' },
  { regions: ['GB'], dial: '+44', example: '7400 123456' },
  { regions: ['NL'], dial: '+31', example: '6 1234 5678' },
  { regions: ['US', 'CA'], dial: '+1', example: '234 567 8900' },
  { regions: ['AE'], dial: '+971', example: '50 123 4567' },
  { regions: ['SA'], dial: '+966', example: '50 123 4567' },
  { regions: ['TR'], dial: '+90', example: '501 234 56 78' },
  { regions: ['CN'], dial: '+86', example: '131 2345 6789' },
  { regions: ['IN'], dial: '+91', example: '98765 43210' },
  { regions: ['BR'], dial: '+55', example: '11 91234 5678' },
]

const { t, locale } = useI18n()
const regionNames = computed(() => new Intl.DisplayNames([localeTag(locale.value)], { type: 'region' }))
const options = computed(() =>
  COUNTRIES.map(({ regions, dial }) => ({
    dial,
    label: `${flagEmoji(regions[0])} ${regions.map((region) => regionNames.value.of(region)).join(' / ')} (${dial})`,
  })),
)

const REGIONAL_INDICATOR_A = 0x1f1e6

const dial = ref('+228')
const local = ref('')
// Placeholder follows the selected country's local format (digit count hint).
const example = computed(() => COUNTRIES.find((country) => country.dial === dial.value)?.example ?? COUNTRIES[0].example)

function sync() {
  model.value = local.value.trim() ? `${dial.value} ${local.value.trim()}` : ''
}
watch([dial, local], sync)

// Reset the visible inputs when the parent clears the model (e.g. after submit).
watch(model, (v) => {
  if (!v) {
    local.value = ''
    dial.value = '+228'
  }
})

// NB: no `w-full` here — width is set per element (the select is fixed-width,
// the input flexes to fill the rest). A shared w-full would override w-[...].
const fieldBase =
  'box-border font-sans text-sm text-fg-1 bg-nova-paper border rounded-sm py-3 outline-none transition-[border-color,box-shadow,background] duration-nova focus:bg-nova-surface'
const okBorder = 'border-line-strong focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)]'
const errBorder = 'border-err focus:border-err focus:shadow-[0_0_0_3px_rgba(192,57,43,0.15)]'

// Regional indicator symbols: "TG" → 🇹🇬.
function flagEmoji(region: string): string {
  return String.fromCodePoint(...[...region].map((letter) => REGIONAL_INDICATOR_A + letter.charCodeAt(0) - 'A'.charCodeAt(0)))
}
</script>

<template>
  <div>
    <label v-if="label" class="text-[11px] font-semibold tracking-wider uppercase text-fg-2">{{ label }}</label>
    <div class="mt-2 flex gap-2">
      <select
        v-model="dial"
        :aria-label="t.form.countryCode"
        :class="[fieldBase, 'w-[150px] shrink-0 cursor-pointer pl-3 pr-2', error ? errBorder : okBorder]"
      >
        <option v-for="option in options" :key="option.dial" :value="option.dial">{{ option.label }}</option>
      </select>
      <input
        v-model="local"
        type="tel"
        inputmode="tel"
        :placeholder="placeholder || example"
        :aria-invalid="error ? true : undefined"
        :class="[fieldBase, 'flex-1 min-w-0 px-3.5', error ? errBorder : okBorder]"
      />
    </div>
    <p v-if="error" class="text-err text-[12px] mt-1.5 mb-0">{{ error }}</p>
  </div>
</template>
