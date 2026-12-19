<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useViewport } from '@/composables/useViewport'
import { useContacts } from '@/composables/useContacts'
import { useNavLinks } from '@/composables/useNavLinks'
import { useSettings } from '@/composables/useSettings'
import { track } from '@/lib/analytics'
import { supabase } from '@/lib/supabase'
import NButton from '@/components/base/NButton.vue'
import NIcon from '@/components/base/NIcon.vue'
import LogoNova from '@/components/base/LogoNova.vue'
import { useI18n } from '@/i18n'

const { isMobile } = useViewport()
const { get, getText, load } = useSettings()
const { t, localePath } = useI18n()
onMounted(load)

// Every page, always in the HTML: on phones the navbar only renders its links once
// opened, and search engines, which read the phone version, would not find them.
const { links: navLinks, load: loadNavLinks } = useNavLinks()
onMounted(loadNavLinks)
const pageLinks = computed(() => [
  ...navLinks.value,
  { label: t.value.footer.vtc, path: localePath('/site-web-vtc') },
])

// Newsletter signup — stores the email in Supabase (`subscribers`); the agency
// exports the list to send their latest projects. Anonymous insert is allowed
// by RLS; reading the list requires the admin login.
const subEmail = ref('')
const subState = ref<'idle' | 'sending' | 'done' | 'error'>('idle')
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
async function subscribe() {
  const email = subEmail.value.trim()
  if (!EMAIL_RE.test(email)) {
    subState.value = 'error'
    return
  }
  subState.value = 'sending'
  const { error } = await supabase.from('subscribers').insert({ email })
  // A duplicate email (unique index) still means "you're subscribed".
  if (error && !/duplicate|unique/i.test(error.message)) {
    subState.value = 'error'
    return
  }
  track('newsletter_subscribed', { already_subscribed: Boolean(error) })
  subState.value = 'done'
  subEmail.value = ''
}

const { contacts } = useContacts()
const socials = computed<[string, string, string][]>(() =>
  (
    [
      ['instagram', 'Instagram', get('social_instagram')],
      ['facebook', 'Facebook', get('social_facebook')],
      ['youtube', 'YouTube', get('social_youtube')],
      ['tiktok', 'TikTok', get('social_tiktok')],
    ] as [string, string, string][]
  ).filter((s) => s[2]),
)
const tagline = computed(() => getText('tagline', t.value.footer.tagline).toUpperCase())
const siteTitle = computed(() => get('site_title', 'Nova Graphik'))
// Footer texts, editable (in both languages) from the dashboard "Pied de page" section.
const description = computed(() => getText('footer_description', t.value.footer.description))
const newsletterTitle = computed(() => getText('footer_newsletter_title', t.value.footer.newsletterTitle))
const newsletterText = computed(() => getText('footer_newsletter_text', t.value.footer.newsletterText))
const copyright = computed(() => getText('footer_copyright', t.value.footer.copyright(siteTitle.value)))
</script>

<template>
  <footer class="bg-nova-navy-900 text-white relative overflow-hidden">
    <img
      src="/assets/compass-mark-white.png"
      alt=""
      class="absolute -right-20 -bottom-20 w-[360px] opacity-[0.06] pointer-events-none"
    />
    <div
      class="mx-auto max-w-[1200px] relative"
      :class="isMobile ? 'px-5 pt-12 pb-7' : 'px-8 pt-[72px] pb-8'"
    >
      <div class="grid grid-cols-1 gap-8 min-[560px]:grid-cols-2 min-[560px]:gap-7 desk:grid-cols-[1.4fr_1fr_1fr_1.3fr] desk:gap-10">
        <div class="min-[560px]:col-span-2 desk:col-span-1">
          <LogoNova variant="white" interactive class="w-[150px] mb-[18px] block" />
          <p class="text-[13.5px] leading-relaxed text-fg-on-dark-2 max-w-[280px] m-0">
            {{ description }}
          </p>
        </div>
        <div>
          <div class="font-glyphic text-[11px] font-semibold tracking-[0.18em] uppercase text-nova-lime mb-4">{{ t.footer.contacts }}</div>
          <component
            :is="contact.href ? 'a' : 'div'"
            v-for="contact in contacts"
            :key="contact.label"
            :href="contact.href"
            class="flex items-start gap-2 text-[13.5px] mb-[11px] text-fg-on-dark-2 no-underline"
            :class="{ 'cursor-pointer transition-colors duration-nova hover:text-white': contact.href }"
          >
            <NIcon :name="contact.icon" :size="15" color="#0cf25d" class="shrink-0 mt-0.5" />
            <span class="min-w-0 break-words">{{ contact.value }}</span>
          </component>
        </div>
        <div>
          <div class="font-glyphic text-[11px] font-semibold tracking-[0.18em] uppercase text-nova-lime mb-4">{{ t.footer.socials }}</div>
          <a
            v-for="[icon, label, href] in socials"
            :key="label"
            :href="href"
            target="_blank"
            rel="noopener"
            class="flex items-center gap-2 text-[13.5px] mb-[11px] cursor-pointer text-fg-on-dark-2 transition-colors duration-nova hover:text-white no-underline"
          >
            <NIcon :name="icon" :size="15" color="#0cf25d" class="shrink-0" /><span class="min-w-0 break-words">{{ label }}</span>
          </a>
        </div>
        <div>
          <div class="font-glyphic text-[11px] font-semibold tracking-[0.18em] uppercase text-nova-lime mb-4">{{ newsletterTitle }}</div>
          <p class="text-[13px] text-fg-on-dark-2 m-0 mb-3">{{ newsletterText }}</p>
          <template v-if="subState === 'done'">
            <p class="text-[13px] text-nova-lime-soft m-0 flex items-center gap-2">
              <NIcon name="check" :size="15" color="#0cf25d" /> {{ t.footer.subscribed }}
            </p>
          </template>
          <template v-else>
            <form class="flex gap-2" @submit.prevent="subscribe">
              <input
                v-model="subEmail"
                type="email"
                :placeholder="t.footer.emailPlaceholder"
                :aria-label="t.footer.emailLabel"
                class="flex-1 min-w-0 bg-white/6 border rounded-sm py-2.5 px-3 text-white text-[13px] font-sans outline-none placeholder:text-fg-on-dark-3 focus:border-nova-lime"
                :class="subState === 'error' ? 'border-err' : 'border-white/20'"
                @input="subState = 'idle'"
              />
              <NButton variant="accent" size="sm" :disabled="subState === 'sending'">
                {{ subState === 'sending' ? '…' : 'OK' }}
              </NButton>
            </form>
            <p v-if="subState === 'error'" class="text-[12px] text-err mt-2 mb-0">{{ t.footer.invalidEmail }}</p>
          </template>
        </div>
      </div>
      <nav
        :aria-label="t.footer.pages"
        class="pt-6 border-t border-white/12 flex flex-wrap gap-x-6 gap-y-3"
        :class="isMobile ? 'mt-9' : 'mt-14'"
      >
        <RouterLink
          v-for="page in pageLinks"
          :key="page.path"
          :to="page.path"
          class="text-[13px] text-fg-on-dark-2 no-underline transition-colors duration-nova hover:text-white"
        >{{ page.label }}</RouterLink>
      </nav>
      <div class="mt-6 pt-5 border-t border-white/12 flex justify-between items-center flex-wrap gap-3">
        <span class="font-glyphic text-[11px] tracking-[0.22em] text-fg-on-dark-3">{{ tagline }}</span>
        <div class="flex items-center gap-4 flex-wrap">
          <RouterLink
            :to="localePath('/faq')"
            class="text-xs text-fg-on-dark-3 no-underline transition-colors duration-nova hover:text-white"
          >{{ t.footer.faq }}</RouterLink>
          <RouterLink
            :to="localePath('/politique-de-confidentialite')"
            class="text-xs text-fg-on-dark-3 no-underline transition-colors duration-nova hover:text-white"
          >{{ t.footer.privacy }}</RouterLink>
          <span class="text-xs text-fg-on-dark-3">{{ copyright }}</span>
        </div>
      </div>
    </div>
  </footer>
</template>
