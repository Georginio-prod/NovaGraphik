<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useContacts } from '@/composables/useContacts'
import { useSettings } from '@/composables/useSettings'
import NContainer from '@/components/base/NContainer.vue'
import PageBanner from '@/components/sections/PageBanner.vue'

interface PolicySection {
  title: string
  paragraphs?: string[]
  items?: string[]
  /** Shown after the list. */
  note?: string
}

const LAST_UPDATED = '13 décembre 2026'

const { load } = useSettings()
onMounted(load)
const { contacts } = useContacts()

const contactValue = (label: string) => contacts.value.find((contact) => contact.label === label)?.value ?? ''
const email = computed(() => contactValue('E-mail'))
const phone = computed(() => contactValue('Téléphone'))
const location = computed(() => contactValue('Localisation'))

const sections = computed<PolicySection[]>(() => [
  {
    title: '1. Qui sommes-nous ?',
    paragraphs: [
      `Le site Nova Graphik Visu est édité par l'agence de communication visuelle Nova Graphik Visu, basée à ${location.value}. Nous sommes responsables du traitement des données personnelles collectées sur ce site.`,
      `Pour toute question relative à vos données, écrivez-nous à ${email.value} ou appelez le ${phone.value}.`,
    ],
  },
  {
    title: '2. Les données que nous collectons',
    paragraphs: ['Nous collectons uniquement les données utiles à nos échanges avec vous :'],
    items: [
      'Demande de devis : nom, adresse e-mail, téléphone, prestations choisies, message et, si vous en ajoutez un, le fichier joint.',
      'Commande avec un code promo : nom, adresse e-mail, téléphone, message, offre et code promo choisis.',
      'Newsletter : votre adresse e-mail.',
      "Mesure d'audience : pages consultées, clics, défilement, durée de visite, type d'appareil et de navigateur, pays ou ville approximatifs, ainsi qu'un enregistrement anonymisé de la navigation (les champs de formulaire sont toujours masqués).",
    ],
  },
  {
    title: '3. Pourquoi nous les utilisons',
    items: [
      'Répondre à vos demandes de devis et vous proposer une offre adaptée.',
      'Enregistrer et suivre vos commandes passées avec un code promo.',
      'Vous envoyer nos derniers projets si vous êtes abonné à la newsletter.',
      'Comprendre comment le site est utilisé afin de l’améliorer et de corriger les erreurs.',
    ],
    note: 'Ces traitements reposent sur votre consentement (newsletter, formulaires que vous choisissez d’envoyer), sur les mesures précontractuelles prises à votre demande (devis, commande) et sur notre intérêt légitime à améliorer le site (mesure d’audience).',
  },
  {
    title: '4. Qui y a accès',
    paragraphs: [
      'Vos données sont réservées à l’équipe Nova Graphik Visu. Nous ne les vendons ni ne les louons jamais.',
      'Lorsque vous passez une commande avec un code promo, vos coordonnées et votre message sont transmis au partenaire qui propose l’offre, afin qu’il puisse vous servir.',
      'Nous faisons appel à des prestataires techniques qui traitent les données pour notre compte uniquement :',
    ],
    items: [
      'Supabase : base de données et stockage des fichiers joints.',
      'Vercel : hébergement du site.',
      'Resend et FormSubmit : envoi des e-mails liés aux devis et aux commandes.',
      "PostHog : mesure d'audience.",
    ],
  },
  {
    title: '5. Transferts hors du Togo',
    paragraphs: [
      'Certains de ces prestataires hébergent les données aux États-Unis ou dans l’Union européenne. Nous les choisissons pour leurs garanties de sécurité et de confidentialité, et nous limitons les données transmises au strict nécessaire.',
    ],
  },
  {
    title: '6. Combien de temps nous les gardons',
    items: [
      'Demandes de devis et commandes : 3 ans après notre dernier échange.',
      'Newsletter : jusqu’à votre désinscription.',
      "Mesure d'audience : 12 mois au maximum.",
    ],
    note: 'À l’issue de ces durées, les données sont supprimées ou rendues anonymes.',
  },
  {
    title: '7. Cookies et stockage local',
    paragraphs: [
      "Le site utilise le stockage de votre navigateur pour mémoriser votre thème (clair ou sombre), accélérer l'affichage des pages et identifier votre visite de façon anonyme pour la mesure d'audience. Aucun cookie publicitaire n'est utilisé.",
      'Vous pouvez à tout moment effacer ces données ou les bloquer depuis les réglages de votre navigateur.',
    ],
  },
  {
    title: '8. Sécurité',
    paragraphs: [
      'Le site est servi en HTTPS, l’accès à l’espace d’administration est protégé par authentification et les droits d’accès à la base de données sont restreints. Les fichiers joints aux devis sont stockés sous un nom aléatoire et ne sont référencés nulle part sur le site.',
    ],
  },
  {
    title: '9. Vos droits',
    paragraphs: [
      'Conformément à la loi togolaise n° 2019-014 du 29 octobre 2019 relative à la protection des données à caractère personnel et, pour les personnes situées dans l’Union européenne, au Règlement général sur la protection des données (RGPD), vous disposez des droits suivants :',
    ],
    items: [
      'accéder à vos données et en obtenir une copie ;',
      'les faire rectifier ou compléter ;',
      'les faire supprimer ;',
      'vous opposer à leur utilisation ou en demander la limitation ;',
      'retirer votre consentement à tout moment, par exemple en vous désinscrivant de la newsletter.',
    ],
  },
  {
    title: '10. Exercer vos droits',
    paragraphs: [
      `Écrivez-nous à ${email.value} en précisant votre demande. Nous vous répondons dans un délai d’un mois.`,
      'Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir l’Instance de Protection des Données à Caractère Personnel (IPDCP) au Togo, ou l’autorité de protection des données de votre pays de résidence.',
    ],
  },
  {
    title: '11. Mise à jour de cette politique',
    paragraphs: [
      'Nous pouvons faire évoluer cette politique, notamment si de nouveaux services apparaissent sur le site. La date de dernière mise à jour figure en haut de cette page.',
    ],
  },
])
</script>

<template>
  <div>
    <PageBanner
      eyebrow="Vos données"
      title="Politique de confidentialité"
      intro="Comment Nova Graphik Visu collecte, utilise et protège vos données personnelles."
    />

    <section class="py-12 tab:py-20 bg-nova-paper">
      <NContainer>
        <div class="max-w-[760px] mx-auto">
          <p class="text-[13px] text-fg-3 m-0 mb-10">Dernière mise à jour : {{ LAST_UPDATED }}</p>
          <article v-for="section in sections" :key="section.title" class="mb-10 last:mb-0">
            <h2 class="font-display font-semibold text-[26px] leading-tight text-fg-1 m-0 mb-4">{{ section.title }}</h2>
            <p
              v-for="paragraph in section.paragraphs"
              :key="paragraph"
              class="text-[15.5px] leading-relaxed text-fg-2 m-0 mb-3"
            >{{ paragraph }}</p>
            <ul v-if="section.items" class="list-disc marker:text-nova-teal m-0 mb-3 pl-5 flex flex-col gap-2 text-[15.5px] leading-relaxed text-fg-2">
              <li v-for="item in section.items" :key="item">{{ item }}</li>
            </ul>
            <p v-if="section.note" class="text-[15.5px] leading-relaxed text-fg-2 m-0">{{ section.note }}</p>
          </article>
        </div>
      </NContainer>
    </section>
  </div>
</template>
