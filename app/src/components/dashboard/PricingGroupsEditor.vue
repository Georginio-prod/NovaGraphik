<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { api } from '@/lib/api'
import { currentAutomaticText, type Translatable, type Translations } from '@/i18n/content'
import NEyebrow from '@/components/base/NEyebrow.vue'
import NIcon from '@/components/base/NIcon.vue'
import IconPicker from '@/components/dashboard/IconPicker.vue'

// Manage the detailed pricing grid BY GROUP (the section headers on the public
// "Grille tarifaire" page: Identité visuelle, Supports imprimés, …).
//
// The backend stores a flat list of pricing_items where `group_title` +
// `group_icon` define the visual grouping. This editor presents that as real
// groups: rename a group (propagated to all its items in one go), change its
// icon, choose whether the one-week discount applies to it, add/remove a whole
// group, and edit prices/labels inline.

interface Item extends Translatable {
  id: number
  group_title: string
  group_icon: string
  group_week_discount: boolean
  name: string
  description: string
  price: string
  visible: number
  position: number
}
type TranslatedKey = 'group_title' | 'name' | 'description' | 'price'
interface Group {
  key: number // stable local id so editing the title never re-groups mid-type
  title: string
  /** English title, copied to every item of the group. */
  titleEn: string
  icon: string
  hasWeekDiscount: boolean
  items: Item[]
}

const groups = ref<Group[]>([])
const loading = ref(true)
const error = ref('')
const saveState = ref<'idle' | 'saving' | 'saved'>('saved')
// Shows the English version of each text under the French one.
const showEnglish = ref(false)

const inputClass =
  'w-full box-border font-sans text-fg-1 bg-nova-paper border border-line-strong rounded-sm px-3 py-2.5 outline-none transition-[border-color,box-shadow,background] duration-nova focus:border-nova-lime focus:shadow-[0_0_0_3px_rgba(12,242,93,0.18)] focus:bg-nova-surface'

let keySeq = 0

onMounted(load)

async function load() {
  loading.value = true
  try {
    const data = await api.get<{ items: Item[] }>('/admin/pricing-items')
    // Group by group_title, preserving first-seen order.
    const byTitle = new Map<string, Group>()
    for (const it of data.items) {
      const t = it.group_title || 'Sans groupe'
      let g = byTitle.get(t)
      if (!g) {
        g = {
          key: keySeq++,
          title: t,
          titleEn: englishText(it, 'group_title'),
          icon: it.group_icon || 'sparkles',
          hasWeekDiscount: it.group_week_discount,
          items: [],
        }
        byTitle.set(t, g)
      }
      g.items.push(it)
    }
    groups.value = [...byTitle.values()]
  } catch {
    error.value = 'Impossible de charger la grille tarifaire.'
  } finally {
    loading.value = false
  }
}

// ── Debounced persistence (keyed so concurrent edits don't clobber) ──────────
const timers = new Map<string, ReturnType<typeof setTimeout>>()
function debounce(key: string, fn: () => Promise<unknown>) {
  saveState.value = 'saving'
  clearTimeout(timers.get(key))
  timers.set(
    key,
    setTimeout(async () => {
      try {
        await fn()
        saveState.value = 'saved'
      } catch {
        saveState.value = 'idle'
        error.value = 'Échec de l’enregistrement.'
      }
    }, 600),
  )
}

function saveItem(it: Item) {
  debounce(`item-${it.id}`, () =>
    api.put(`/admin/pricing-items/${it.id}`, {
      name: it.name,
      description: it.description,
      price: it.price,
      i18n: it.i18n ?? {},
    }),
  )
}

// Corrections of the automatic English live in each row's i18n.en; an empty one keeps the automatic text.
function englishText(it: Item, key: TranslatedKey): string {
  const value = it.i18n?.en?.[key]
  return typeof value === 'string' ? value : ''
}

/** What the English site shows while the field is empty: the automatic translation, or the French. */
function englishPlaceholder(it: Item | undefined, key: TranslatedKey): string {
  if (!it) return ''
  return currentAutomaticText(it, key, it[key]) || it[key]
}

function withEnglishText(it: Item, key: TranslatedKey, value: string): Translations {
  return { ...it.i18n, en: { ...it.i18n?.en, [key]: value } }
}

function setEnglishText(it: Item, key: TranslatedKey, value: string) {
  it.i18n = withEnglishText(it, key, value)
  saveItem(it)
}

// Group-level fields are stored on every item of the group.
const groupFields = (g: Group) => ({
  group_title: g.title,
  group_icon: g.icon,
  group_week_discount: g.hasWeekDiscount,
})

// Rename / re-icon / toggle the discount of a whole group → write it to every item.
function saveGroup(g: Group) {
  const fields = groupFields(g)
  for (const it of g.items) {
    Object.assign(it, fields)
    it.i18n = withEnglishText(it, 'group_title', g.titleEn)
  }
  debounce(`group-${g.key}`, async () => {
    await Promise.all(
      g.items.map((it) => api.put(`/admin/pricing-items/${it.id}`, { ...fields, i18n: it.i18n })),
    )
  })
}

async function addItem(g: Group) {
  try {
    saveState.value = 'saving'
    const { item } = await api.post<{ item: Item }>('/admin/pricing-items', {
      ...groupFields(g),
      name: 'Nouvelle prestation',
      description: '',
      price: '',
      i18n: { en: { group_title: g.titleEn } },
    })
    g.items.push(item)
    saveState.value = 'saved'
  } catch {
    error.value = 'Impossible d’ajouter la prestation.'
  }
}

async function removeItem(g: Group, it: Item) {
  g.items = g.items.filter((x) => x.id !== it.id)
  try {
    await api.del(`/admin/pricing-items/${it.id}`)
  } catch {
    error.value = 'Suppression impossible.'
    load()
  }
}

async function addGroup() {
  try {
    saveState.value = 'saving'
    const group: Group = {
      key: keySeq++,
      title: 'Nouveau groupe',
      titleEn: '',
      icon: 'sparkles',
      hasWeekDiscount: true,
      items: [],
    }
    const { item } = await api.post<{ item: Item }>('/admin/pricing-items', {
      ...groupFields(group),
      name: 'Nouvelle prestation',
      description: '',
      price: '',
    })
    groups.value.push({ ...group, items: [item] })
    saveState.value = 'saved'
  } catch {
    error.value = 'Impossible d’ajouter le groupe.'
  }
}

async function removeGroup(g: Group) {
  if (!confirm(`Supprimer le groupe « ${g.title} » et ses ${g.items.length} prestation(s) ?`)) return
  const snapshot = g.items.slice()
  groups.value = groups.value.filter((x) => x.key !== g.key)
  try {
    await Promise.all(snapshot.map((it) => api.del(`/admin/pricing-items/${it.id}`)))
  } catch {
    error.value = 'Suppression du groupe impossible.'
    load()
  }
}
</script>

<template>
  <div class="flex justify-between items-center mb-1.5 gap-4">
    <div>
      <NEyebrow>Tableau de bord</NEyebrow>
      <h1 class="font-display text-[28px] tab:text-[32px] font-semibold mt-1.5 mb-0 text-fg-1">
        Grille tarifaire détaillée
      </h1>
    </div>
    <span class="flex items-center gap-1.5 text-[11px]" :class="saveState === 'saving' ? 'text-warn' : 'text-ok'">
      <span class="w-[7px] h-[7px] rounded-full bg-current" />
      {{ saveState === 'saving' ? 'Enregistrement…' : 'Enregistré' }}
    </span>
  </div>
  <p class="text-[13.5px] text-fg-3 my-1 mb-6">
    Les prestations regroupées par section (Identité visuelle, Supports imprimés…). Renommez une
    section, changez son icône, ajoutez des prestations et mettez à jour les prix.
  </p>
  <p v-if="error" class="text-err text-[13px] mb-4">{{ error }}</p>

  <label class="inline-flex items-center gap-2 mb-5 text-[13px] text-fg-2 cursor-pointer">
    <input v-model="showEnglish" type="checkbox" class="w-4 h-4 accent-nova-lime" />
    Afficher la version anglaise (traduite automatiquement, en grisé ; écrivez seulement pour corriger)
  </label>

  <div v-if="!loading" class="flex flex-col gap-6 max-w-[860px]">
    <!-- Each group -->
    <div
      v-for="g in groups"
      :key="g.key"
      class="bg-nova-surface border border-line rounded-lg p-4 tab:p-5 shadow-nova-xs"
    >
      <!-- Group header: icon + title + delete -->
      <div class="flex items-center gap-3 flex-wrap">
        <IconPicker v-model="g.icon" @update:model-value="saveGroup(g)" />
        <input
          v-model="g.title"
          class="flex-1 min-w-[180px] font-display text-[20px] font-semibold text-fg-1 bg-transparent border-b border-transparent hover:border-line focus:border-nova-lime outline-none py-1"
          placeholder="Nom de la section"
          @input="saveGroup(g)"
        />
        <button
          class="p-2 text-fg-3 hover:text-err shrink-0"
          title="Supprimer la section"
          @click="removeGroup(g)"
        >
          <NIcon name="trash-2" :size="16" />
        </button>
      </div>
      <label class="mt-2 inline-flex items-center gap-2 text-[12.5px] text-fg-2 cursor-pointer">
        <input
          v-model="g.hasWeekDiscount"
          type="checkbox"
          class="accent-nova-teal w-4 h-4"
          @change="saveGroup(g)"
        />
        Remise « Une semaine » (−10 %) appliquée dans le devis
      </label>
      <input
        v-if="showEnglish"
        v-model="g.titleEn"
        class="w-full mt-1 text-[14px] text-fg-1 bg-transparent border-b border-dashed border-line-strong focus:border-nova-lime outline-none py-1"
        :placeholder="`EN : ${englishPlaceholder(g.items[0], 'group_title')}`"
        @input="saveGroup(g)"
      />

      <!-- Items -->
      <div class="mt-4 flex flex-col gap-2.5">
        <div
          v-for="it in g.items"
          :key="it.id"
          class="grid grid-cols-1 tab:grid-cols-[1.1fr_1.6fr_0.7fr_auto] gap-2 tab:gap-3 items-center border border-line rounded-md p-2.5"
        >
          <input
            v-model="it.name"
            :class="inputClass"
            placeholder="Prestation (ex. Logo professionnel)"
            @input="saveItem(it)"
          />
          <input
            v-model="it.description"
            :class="inputClass"
            placeholder="Description du livrable"
            @input="saveItem(it)"
          />
          <div class="flex items-center gap-1">
            <input
              v-model="it.price"
              :class="[inputClass, 'text-right']"
              placeholder="25 000"
              @input="saveItem(it)"
            />
            <span class="text-[11px] text-fg-3 shrink-0">FCFA</span>
          </div>
          <button
            class="p-2 text-fg-3 hover:text-err justify-self-end"
            title="Supprimer la prestation"
            @click="removeItem(g, it)"
          >
            <NIcon name="trash-2" :size="14" />
          </button>
          <template v-if="showEnglish">
            <input
              v-for="key in (['name', 'description', 'price'] as const)"
              :key="key"
              :value="englishText(it, key)"
              :class="[inputClass, 'border-dashed text-[13px]', key === 'price' && 'text-right']"
              :placeholder="`EN : ${englishPlaceholder(it, key)}`"
              @input="setEnglishText(it, key, ($event.target as HTMLInputElement).value)"
            />
            <span />
          </template>
        </div>

        <button
          class="flex items-center justify-center gap-2 p-2.5 rounded-md border border-dashed border-line-strong text-nova-teal text-[12px] font-semibold hover:border-nova-teal"
          @click="addItem(g)"
        >
          <NIcon name="plus" :size="14" /> Ajouter une prestation
        </button>
      </div>
    </div>

    <!-- Add a whole group -->
    <button
      class="flex items-center justify-center gap-2 p-[14px] rounded-md border-[1.5px] border-dashed border-line-strong text-nova-teal text-[13px] font-semibold hover:border-nova-teal"
      @click="addGroup"
    >
      <NIcon name="plus" :size="16" /> Ajouter une section
    </button>
  </div>
  <p v-else class="text-fg-3">Chargement…</p>
</template>
