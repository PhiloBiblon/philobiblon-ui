<template>
  <div>
    <template v-if="isHome">
      <home-hero />
      <home-record-types />
    </template>
    <div class="wrap wiki">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <article v-if="contentToView" class="prose" v-html="contentToView" />
      <item-util-load-error v-else-if="loadError" @retry="load" />
      <v-skeleton-loader v-else-if="loading" class="prose" type="heading, paragraph, paragraph, paragraph" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { $wikibase, $sanitize } = useNuxtApp()
const { locale } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const baseURL = useRuntimeConfig().app.baseURL.replace(/\/$/, '')

const pageName = route.params.page
const wikiPage = getWikiPage(pageName)
const contentToView = ref(null)
const loading = ref(true)
const loadError = ref(false)

const isHome = computed(() => removeLocalePrefix(pageName) === 'Welcome')

// The wiki pages carry their own translated heading.
useHead({
  title: () => isHome.value || !contentToView.value
    ? null
    : new DOMParser().parseFromString(contentToView.value, 'text/html').querySelector('h1')?.textContent
})

onMounted(load)

async function load () {
  loading.value = true
  loadError.value = false
  try {
    const html = await $wikibase.getWikibasePage(wikiPage).then(contentPage)
    contentToView.value = prepareContent(html)
  } catch (error) {
    console.error(error)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function prepareContent (html) {
  return $sanitize(html)
    .replaceAll('<a href="#', '<a href="' + window.location.pathname + '#')
    .replace(/href="(?!https?:|\/|#|mailto:)([^"]+)"/g, (_, path) => {
      const hasLocale = ['en', 'ca', 'es', 'gl', 'pt'].some(l => path.startsWith(l + '/'))
      return hasLocale ? `href="${baseURL}/${path}"` : `href="${baseURL}/${locale.value}/${path}"`
    })
}

function getWikiPage (page) {
  let localePrefix = getLocalePrefix(page)
  if (localePrefix === null) {
    localePrefix = locale.value
  } else {
    page = removeLocalePrefix(page)
  }
  return `${localePrefix}_${page}`
}

function getLocalePrefix (page) {
  const regex = /^[a-z]{2}_/
  if (regex.test(page)) {
    return page.split('_')[0]
  }
  return null
}

function removeLocalePrefix (page) {
  const regex = /^[a-z]{2}_/
  if (regex.test(page)) {
    page = page.split('_')[1]
  }
  return page
}

function contentPage (data) {
  if (data.error) {
    return `Error rendering page '${wikiPage}': ${data.error.info}`
  } else {
    return parseLinks(data.parse.wikitext)
  }
}

function parseLinks (content) {
  const EXTERNAL_LINK_RE = /\[(https?:\/\/[^\s\]]+)(?:\s([^\]]*))?\]/g
  const INTERNAL_LINK_RE = /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g
  return content
    .replace(EXTERNAL_LINK_RE, (match, url, text) => `<a href='${url}' target='_blank' rel='noopener noreferrer'>${text || url}</a>`)
    .replace(INTERNAL_LINK_RE, (match, g1, g2) => parseInternalLink(g1, g2))
}

function parseInternalLink (link, text) {
  const originalLink = link
  if (!link.startsWith('/')) {
    link = `/wiki/${link}`
  }
  return `<a href='${baseURL}${localePath(link)}'>${text || originalLink}</a>`
}
</script>

<style scoped>
.wiki {
  padding-top: 32px;
}
</style>
