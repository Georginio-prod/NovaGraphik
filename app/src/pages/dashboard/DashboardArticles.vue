<script setup lang="ts">
import type { Article } from '@/lib/api'
import { hasReadableDate, sortNewestFirst } from '@/lib/blog'
import { todayFrenchDate } from '@/lib/frenchDate'
import EntityListEditor from '@/components/dashboard/EntityListEditor.vue'

const UNREADABLE_DATE_HINT = 'date à corriger'

// The dashboard edits the French rows: their own dates set the order.
const newestFirst = (articles: Article[]) => sortNewestFirst(articles, articles)

function articleSubLabel(article: Article): string {
  const date = hasReadableDate(article) ? article.date : UNREADABLE_DATE_HINT
  return [article.category, date].filter(Boolean).join(' · ')
}
</script>

<template>
  <EntityListEditor
    endpoint="articles"
    title="Blogs"
    subtitle="Le blog classe les articles du plus récent au plus ancien, selon leur date. Le plus récent avec une image passe « à la une ». Chaque catégorie devient un filtre sur la page Blogs."
    add-label="Ajouter un article"
    :fields="[
      { key: 'cover_image', label: 'Image de couverture', type: 'image' },
      { key: 'title', label: 'Titre', placeholder: 'Titre de l’article', translatable: true },
      { key: 'category', label: 'Catégorie', placeholder: 'Choisissez une catégorie existante ou créez-en une', suggestExisting: true, translatable: true },
      { key: 'date', label: 'Date de publication', type: 'date', translatable: true },
      { key: 'excerpt', label: 'Extrait', type: 'textarea', rows: 3, placeholder: 'Phrase d’accroche', translatable: true },
      { key: 'body', label: 'Contenu', type: 'textarea', rows: 6, placeholder: 'Article complet (optionnel)', translatable: true },
    ]"
    :sort-items="newestFirst"
    :item-label="(it) => it.title"
    :item-sub-label="articleSubLabel"
    :new-defaults="{ title: 'Nouvel article', category: '', excerpt: '', body: '', date: todayFrenchDate() }"
  />
</template>
