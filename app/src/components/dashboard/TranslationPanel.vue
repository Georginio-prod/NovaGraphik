<script setup lang="ts">
import { computed } from 'vue'
import { currentAutomaticText, type Translatable, type Translations } from '@/i18n/content'
import type { Locale } from '@/i18n/locales'

// "English version" block of a dashboard editor. French stays in the row's own
// columns and is translated automatically after each save (row.i18n_auto),
// shown here as the placeholder. This edits row.i18n.en, the admin's own
// corrections: an empty field keeps the automatic translation.

export interface TranslationField {
  /** Column of the row, or a dotted path into a jsonb column (e.g. "data.buttonLabel"). */
  key: string
  label: string
  type?: 'text' | 'textarea' | 'list' | 'objectList'
  rows?: number
  /** For an objectList: the text fields of each item. */
  subfields?: { key: string; label: string }[]
}

const props = withDefaults(
  defineProps<{
    /** The French row being edited, with its automatic translation (source of the placeholders). */
    source: Translatable
    fields: TranslationField[]
    locale?: Exclude<Locale, 'fr'>
  }>(),
  { locale: 'en' },
)
const translations = defineModel<Translations | null | undefined>({ required: true })
const emit = defineEmits<{ edit: [] }>()

const LOCALE_TITLES: Record<Exclude<Locale, 'fr'>, string> = { en: 'Version anglaise' }

const translation = computed<Record<string, unknown>>(() => translations.value?.[props.locale] ?? {})

/** Value at a dotted path, through objects and arrays ("data.items.0.title"). */
function read(root: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((value, key) => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[key] : undefined), root)
}

function write(root: Record<string, unknown>, path: string, value: unknown): Record<string, unknown> {
  const [key, ...rest] = path.split('.')
  if (!rest.length) return { ...root, [key]: value }
  const child = isRecord(root[key]) ? (root[key] as Record<string, unknown>) : {}
  return { ...root, [key]: write(child, rest.join('.'), value) }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function sourceList(field: TranslationField): unknown[] {
  const list = read(props.source, field.key)
  return Array.isArray(list) ? list : []
}

function translatedText(path: string): string {
  const value = read(translation.value, path)
  return typeof value === 'string' ? value : ''
}

function sourceText(path: string): string {
  const value = read(props.source, path)
  return typeof value === 'string' ? value : ''
}

/** What the English site shows when the field is left empty. */
function placeholder(path: string): string {
  const french = sourceText(path)
  return currentAutomaticText(props.source, path, french) || french
}

function setValue(path: string, value: unknown) {
  translations.value = { ...translations.value, [props.locale]: write(translation.value, path, value) }
  emit('edit')
}

// Lists are translated item by item, aligned on the French list.
function setListItem(field: TranslationField, index: number, value: unknown) {
  const current = read(translation.value, field.key)
  const list = sourceList(field).map((_, i) => (Array.isArray(current) ? current[i] : undefined) ?? (field.type === 'list' ? '' : {}))
  list[index] = value
  setValue(field.key, list)
}

function setObjectListText(field: TranslationField, index: number, subkey: string, value: string) {
  const current = read(translation.value, field.key)
  const item = Array.isArray(current) && isRecord(current[index]) ? current[index] : {}
  setListItem(field, index, { ...item, [subkey]: value })
}

const inputClass =
  'w-full box-border font-sans text-fg-1 bg-nova-paper border border-line-strong rounded-sm px-3.5 py-3 outline-none mt-2 transition-[border-color,box-shadow,background] duration-nova focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)] focus:bg-nova-surface placeholder:text-fg-3/70'
const labelClass = 'block text-[11px] font-semibold tracking-wider uppercase text-fg-2 mt-4'
</script>

<template>
  <details class="mt-7 rounded-md border border-dashed border-line-strong bg-nova-fog/40 px-4 pb-4 pt-3">
    <summary class="cursor-pointer select-none text-[12px] font-semibold tracking-wider uppercase text-nova-teal">
      {{ LOCALE_TITLES[locale] }}
    </summary>
    <p class="text-[12px] text-fg-3 mt-2 mb-0">
      Traduite automatiquement quelques secondes après chaque enregistrement : la traduction affichée sur le site
      (/{{ locale }}) apparaît en grisé. Écrivez dans un champ seulement pour la corriger.
    </p>

    <template v-for="field in fields" :key="field.key">
      <label :class="labelClass">{{ field.label }}</label>

      <div v-if="field.type === 'list'" class="flex flex-col gap-2 mt-2">
        <input
          v-for="(_, index) in sourceList(field)"
          :key="index"
          :value="translatedText(`${field.key}.${index}`)"
          :placeholder="placeholder(`${field.key}.${index}`)"
          :class="[inputClass, '!mt-0']"
          @input="setListItem(field, index, ($event.target as HTMLInputElement).value)"
        />
        <p v-if="!sourceList(field).length" class="text-[12px] text-fg-3 m-0">Ajoutez d'abord les éléments en français.</p>
      </div>

      <div v-else-if="field.type === 'objectList'" class="flex flex-col gap-3 mt-2">
        <div v-for="(_, index) in sourceList(field)" :key="index" class="rounded-sm border border-line p-3 bg-nova-surface">
          <span class="text-[11px] text-fg-3">#{{ index + 1 }}</span>
          <template v-for="subfield in field.subfields ?? []" :key="subfield.key">
            <input
              v-if="sourceText(`${field.key}.${index}.${subfield.key}`)"
              :value="translatedText(`${field.key}.${index}.${subfield.key}`)"
              :placeholder="`${subfield.label} : ${placeholder(`${field.key}.${index}.${subfield.key}`)}`"
              :class="inputClass"
              @input="setObjectListText(field, index, subfield.key, ($event.target as HTMLInputElement).value)"
            />
          </template>
        </div>
        <p v-if="!sourceList(field).length" class="text-[12px] text-fg-3 m-0">Ajoutez d'abord les éléments en français.</p>
      </div>

      <textarea
        v-else-if="field.type === 'textarea'"
        :value="translatedText(field.key)"
        :placeholder="placeholder(field.key)"
        :rows="field.rows || 4"
        :class="[inputClass, 'text-sm resize-y']"
        @input="setValue(field.key, ($event.target as HTMLTextAreaElement).value)"
      />

      <input
        v-else
        :value="translatedText(field.key)"
        :placeholder="placeholder(field.key)"
        :class="inputClass"
        @input="setValue(field.key, ($event.target as HTMLInputElement).value)"
      />
    </template>
  </details>
</template>
