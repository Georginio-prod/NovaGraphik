<script setup lang="ts">
import { ref } from 'vue'
import EntityListEditor from '@/components/dashboard/EntityListEditor.vue'

const tab = ref<'partners' | 'testimonials'>('partners')
</script>

<template>
  <div class="flex gap-2 mb-6">
    <button
      class="px-4 py-2 rounded-sm text-[13px] font-semibold border transition-colors duration-nova"
      :class="tab === 'partners' ? 'bg-nova-navy text-white border-nova-navy' : 'bg-nova-surface text-fg-2 border-line-strong hover:border-nova-navy'"
      @click="tab = 'partners'"
    >
      Partenaires
    </button>
    <button
      class="px-4 py-2 rounded-sm text-[13px] font-semibold border transition-colors duration-nova"
      :class="tab === 'testimonials' ? 'bg-nova-navy text-white border-nova-navy' : 'bg-nova-surface text-fg-2 border-line-strong hover:border-nova-navy'"
      @click="tab = 'testimonials'"
    >
      Témoignages des partenaires
    </button>
  </div>

  <EntityListEditor
    v-if="tab === 'partners'"
    endpoint="partners"
    title="Partenaires"
    subtitle="Les marques partenaires affichées sur la page Partenaires."
    add-label="Ajouter un partenaire"
    :fields="[
      { key: 'logo_url', label: 'Logo', type: 'image' },
      { key: 'name', label: 'Nom', placeholder: 'Ex. Visiosphere' },
    ]"
    :item-label="(it) => it.name"
    :new-defaults="{ name: 'Nouveau partenaire', logo_url: '' }"
  />

  <EntityListEditor
    v-else
    endpoint="testimonials"
    title="Témoignages"
    subtitle="Chaque partenaire a déjà un témoignage intégré au site. Pour changer le sien, ajoutez-en un ici avec son nom écrit exactement comme dans l’onglet Partenaires : il remplace le texte du site, avec son logo. Un avis signé d’un autre nom ne s’affiche pas."
    add-label="Ajouter un témoignage"
    :fields="[
      { key: 'quote', label: 'Citation', type: 'textarea', rows: 4, placeholder: 'Ce que dit le partenaire…', translatable: true },
      { key: 'author_name', label: 'Nom du partenaire', placeholder: 'Ex. Pharmacie Aurore' },
      { key: 'author_role', label: 'Activité', placeholder: 'Ex. Pharmacie', translatable: true },
    ]"
    :item-label="(it) => it.author_name"
    :item-sub-label="(it) => it.author_role"
    :new-defaults="{ quote: '', author_name: 'Nouveau partenaire', author_role: '' }"
  />
</template>
