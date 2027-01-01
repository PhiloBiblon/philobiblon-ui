<template>
  <footer class="site-footer" :class="{ 'site-footer--compact': compact }">
    <div class="wrap">
      <div v-if="!compact" class="site-footer__top">
        <div class="site-footer__project">
          <a class="site-footer__blog" href="https://philoblog.hypotheses.org/" target="_blank" rel="noopener">
            Philo<b>Blog</b>
          </a>
          <div class="site-footer__social">
            <a
              v-for="network in networks"
              :key="network.name"
              :href="network.url"
              :aria-label="network.name"
              :title="network.name"
              target="_blank"
              rel="noopener"
            >
              <component :is="network.icon" />
            </a>
          </div>
        </div>
        <nav class="site-footer__links" aria-label="PhiloBiblon">
          <NuxtLink v-for="link in projectLinks" :key="link.path" :to="localePath(link.path)">
            {{ t(link.label) }}
          </NuxtLink>
        </nav>
        <nav class="site-footer__links" :aria-label="t('footer.bibliographies')">
          <NuxtLink v-for="link in bibliographyLinks" :key="link.path" :to="localePath(link.path)">
            {{ link.label }}
          </NuxtLink>
        </nav>
      </div>

      <div v-if="!compact" class="site-footer__partners">
        <a
          v-for="partner in partners"
          :key="partner.name"
          :href="partner.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img :src="partner.logo" :alt="partner.name" :height="partner.height" loading="lazy">
        </a>
      </div>

      <div class="site-footer__legal">
        <span>&copy; {{ new Date().getFullYear() }} PhiloBiblon<template v-if="!compact">. {{ t('footer.citation') }}</template></span>
        <span class="site-footer__legal-end">
          <v-tooltip location="top" max-width="420">
            <template #activator="{ props: tooltipProps }">
              <NuxtLink v-bind="tooltipProps" :to="localePath('/privacy-policy')">
                {{ t('privacyPolicy.label') }}
              </NuxtLink>
            </template>
            {{ t('privacyPolicy.tooltip') }}
          </v-tooltip>
          <span>v.{{ config.version }}</span>
        </span>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import BlueskyIcon from '~/components/icons/social/BlueskyIcon.vue'
import InstagramIcon from '~/components/icons/social/InstagramIcon.vue'
import MastodonIcon from '~/components/icons/social/MastodonIcon.vue'
import YoutubeIcon from '~/components/icons/social/YoutubeIcon.vue'

defineProps({
  // A single line: copyright, privacy policy and version.
  compact: { type: Boolean, default: false }
})

const { t } = useI18n()
const config = useRuntimeConfig().public
const baseURL = useRuntimeConfig().app.baseURL.replace(/\/$/, '')
const localePath = useLocalePath()

const projectLinks = [
  { label: 'footer.about', path: '/wiki/About' },
  { label: 'footer.help', path: '/wiki/Help' },
  { label: 'footer.resources', path: '/wiki/Resources' },
  { label: 'footer.collaborate', path: '/wiki/Collaborate' },
  { label: 'footer.how_to_cite', path: '/wiki/Citation' }
]

const bibliographyLinks = [
  { label: 'BETA', path: '/wiki/Beta' },
  { label: 'BIPA', path: '/wiki/Bipa' },
  { label: 'BITAGAP', path: '/wiki/Bitagap' },
  { label: 'BITECA', path: '/wiki/Biteca' }
]

const networks = [
  { name: 'Bluesky', url: 'https://bsky.app/profile/philobiblon.bsky.social', icon: BlueskyIcon },
  { name: 'Mastodon', url: 'https://hcommons.social/@PhiloBiblon_Berkeley', icon: MastodonIcon },
  { name: 'YouTube', url: 'https://youtube.com/channel/UCOVWrLQiC1bPvt57pYQQeJQ/videos', icon: YoutubeIcon },
  { name: 'Instagram', url: 'https://instagram.com/p/B6Ihdigpv1G/', icon: InstagramIcon }
]

const partners = [
  { name: 'Universitat de Barcelona', url: 'https://www.ub.edu', logo: `${baseURL}/img/footer/universitat_barcelona.png`, height: 44 },
  { name: 'Universitat Pompeu Fabra', url: 'https://www.upf.edu', logo: `${baseURL}/img/footer/upf.png`, height: 52 },
  { name: 'The Bancroft Library', url: 'https://bancroft.berkeley.edu', logo: `${baseURL}/img/footer/the_bancroft.png`, height: 52 },
  { name: 'Fundación Ignacio Larramendi', url: 'https://larramendi.es/fundacion/', logo: `${baseURL}/img/footer/ilf.png`, height: 71 },
  { name: 'Fundación Duques de Soria', url: 'https://fds.es', logo: `${baseURL}/img/footer/fds.png`, height: 30 }
]
</script>

<style scoped>
.site-footer {
  margin-top: 64px;
  padding-block: 32px 20px;
  border-top: 1px solid var(--pb-line);
}

.site-footer a {
  color: var(--pb-ink);
  text-decoration: none;
}

.site-footer a:hover {
  color: var(--pb-rubric);
  text-decoration: underline;
}

/* A logo: without the arrow of the external links */
.site-footer .site-footer__blog {
  padding: 0;
  background: none;
}

.site-footer__top {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) minmax(0, 2fr) minmax(0, 1fr);
  gap: 24px 40px;
}

.site-footer__blog {
  font-family: var(--v-font-heading);
  font-size: 1.75rem;
  line-height: 1.2;
}

.site-footer__blog b {
  font-weight: 400;
  color: var(--pb-rubric);
}

.site-footer__social {
  display: flex;
  gap: 4px;
  margin: 8px 0 0 -8px;
}

.site-footer__social a {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
}

.site-footer__social :deep(svg) {
  width: 24px;
  height: 24px;
}

.site-footer__links {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  align-content: start;
  gap: 2px 24px;
}

.site-footer__links:last-child {
  grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
}

.site-footer__links a {
  padding-block: 6px;
}

.site-footer__partners {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px 40px;
  margin-top: 28px;
  padding-block: 24px;
  border-block: 1px solid var(--pb-line);
}

.site-footer__partners img {
  display: block;
  width: auto;
}

.site-footer__legal {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 24px;
  margin-top: 16px;
  font-size: .9375rem;
  color: var(--pb-ink-soft);
}

.site-footer__legal-end {
  display: flex;
  gap: 24px;
}

.site-footer--compact {
  margin-top: 48px;
  padding-block: 14px;
}

.site-footer--compact .site-footer__legal {
  margin-top: 0;
}

@media (max-width: 759px) {
  .site-footer__top {
    grid-template-columns: minmax(0, 1fr);
  }

  .site-footer__links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .site-footer__partners {
    justify-content: flex-start;
  }
}
</style>
