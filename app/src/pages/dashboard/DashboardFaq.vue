<script setup lang="ts">
import EntityListEditor from '@/components/dashboard/EntityListEditor.vue'
</script>

<template>
  <EntityListEditor
    endpoint="faq"
    title="Questions fréquentes"
    subtitle="Les questions et réponses de la page FAQ, dans l'ordre affiché."
    add-label="Ajouter une question"
    :fields="[
      { key: 'question', label: 'Question', placeholder: 'Ex. Combien de temps faut-il pour réaliser mon projet ?', translatable: true },
      { key: 'answer', label: 'Réponse', type: 'textarea', rows: 5, placeholder: 'La réponse affichée sous la question…', translatable: true },
    ]"
    :item-label="(it) => it.question"
    :new-defaults="{ question: 'Nouvelle question', answer: '' }"
  />
</template>
