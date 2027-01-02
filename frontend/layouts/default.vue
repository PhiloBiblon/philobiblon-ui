<template>
  <v-app>
    <a class="skip-link" href="#content">{{ t('menu.skip_to_content') }}</a>
    <v-app-bar color="primary" :height="64" flat class="site-bar">
      <template v-if="!isSearchOpen">
        <v-app-bar-nav-icon
          class="d-lg-none"
          :aria-label="t('menu.toggle')"
          :aria-expanded="drawer"
          @click.stop="drawer = !drawer"
        />
        <NuxtLink :to="localePath('/wiki/Welcome')" class="wordmark"><b>Philo</b>Biblon</NuxtLink>
      </template>
      <div v-if="!isHome && (mdAndUp || isSearchOpen)" class="site-bar__search">
        <v-btn
          v-if="isSearchOpen"
          icon="mdi-arrow-left"
          :aria-label="t('menu.close_search')"
          @click="isSearchOpen = false"
        />
        <search-simple :autofocus="isSearchOpen" @selected="isSearchOpen = false" />
      </div>
      <template v-if="!isSearchOpen">
        <v-spacer v-if="isHome || !mdAndUp" />
        <v-btn
          v-if="!isHome && !mdAndUp"
          icon="mdi-magnify"
          :aria-label="t('wiki.search.placeholder')"
          @click="isSearchOpen = true"
        />
        <languages-menu />
        <v-menu v-if="authStore.isLogged" location="bottom end">
          <template #activator="{ props: activatorProps }">
            <v-btn
              v-bind="activatorProps"
              class="site-bar__action"
              prepend-icon="mdi-account-circle-outline"
              append-icon="mdi-chevron-down"
              :aria-label="username"
            >
              <span v-if="!xs">{{ username }}</span>
            </v-btn>
          </template>
          <v-list>
            <v-list-item prepend-icon="mdi-logout" :title="t('auth.logout.label')" @click="logout" />
          </v-list>
        </v-menu>
        <v-btn v-else-if="xs" icon="mdi-login" :aria-label="t('auth.login.label')" @click="login" />
        <v-btn v-else class="site-bar__action" @click="login">
          {{ t('auth.login.label') }}
        </v-btn>
      </template>
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" :permanent="!mdAndDown" :width="248" class="site-nav" :aria-label="t('menu.label')">
      <v-list density="compact" nav role="group">
        <v-list-item
          :to="localePath('/wiki/Welcome')"
          prepend-icon="mdi-home-outline"
          :title="t('menu.item.welcome.label')"
        />
        <v-list-subheader>{{ t('menu.item.search.label') }}</v-list-subheader>
        <v-list-item
          v-for="type in RECORD_TYPES"
          :key="type.id"
          :to="localePath(`/search/${type.id}/query`)"
          :active="type.id === currentTable"
          :prepend-icon="type.icon"
          :title="t(`menu.item.search.item.${type.id}.label`)"
        />
        <v-list-group v-if="authStore.isLogged" value="create" class="site-nav__group">
          <template #activator="{ props: activatorProps, isOpen }">
            <v-list-item
              v-bind="activatorProps"
              role="button"
              :aria-expanded="isOpen"
              :aria-selected="null"
              prepend-icon="mdi-plus"
              :title="t('item.create.button.text')"
            />
          </template>
          <v-list-item
            v-for="type in RECORD_TYPES"
            :key="type.id"
            :to="localePath(`/item/${type.id}/create`)"
            exact
            :title="t(`menu.item.create.item.${type.id}.label`)"
          />
        </v-list-group>
        <v-divider class="my-3" />
        <v-list-item
          v-for="item in PROJECT_PAGES"
          :key="item.id"
          :to="localePath(item.path)"
          :prepend-icon="item.icon"
          :title="t(`menu.item.${item.id}.label`)"
        />
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <div id="content" class="page" tabindex="-1">
        <slot />
      </div>
      <philo-footer :compact="isWorkPage" />
    </v-main>
  </v-app>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDisplay } from 'vuetify'
import { RECORD_TYPES } from '~/service/record-types'
import { useAuthStore } from '~/stores/auth'
import { useCurrentRecordStore } from '~/stores/currentRecord'

// Pages about the project: their content is in the FactGrid wiki.
const PROJECT_PAGES = [
  { id: 'help', path: '/wiki/Help', icon: 'mdi-help-circle-outline' },
  { id: 'resources', path: '/wiki/Resources', icon: 'mdi-link-variant' },
  { id: 'how_to_cite', path: '/wiki/Citation', icon: 'mdi-comment-quote-outline' },
  { id: 'collaborate', path: '/wiki/Collaborate', icon: 'mdi-handshake-outline' },
  { id: 'about', path: '/wiki/About', icon: 'mdi-information-outline' }
]

const { $notification, $wikibase } = useNuxtApp()
const { t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const { mdAndDown, mdAndUp, xs } = useDisplay()
const authStore = useAuthStore()
const currentRecordStore = useCurrentRecordStore()

useSessionTimer()

const previousPathCookie = useCookie('previous-path', { path: '/', maxAge: 5 * 60 })
const oauthCookie = useCookie('oauth')

const drawer = ref(false)
// In Vuetify 3, v-model overrides permanent; open drawer automatically on desktop
watch(mdAndDown, (isMobile) => { drawer.value = !isMobile }, { immediate: true })

// Narrow screens have no room for the search field: a button opens it over the whole bar.
const isSearchOpen = ref(false)
watch(mdAndUp, (isWide) => { if (isWide) isSearchOpen.value = false })
watch(() => route.path, () => { isSearchOpen.value = false })

const username = computed(() => authStore.username || '')
// The home page has its own, larger search field.
const isHome = computed(() => /\/wiki\/([a-z]{2}_)?Welcome$/.test(route.path))
// Searches and items are for working with the data: there the footer is a single line.
const isWorkPage = computed(() => /\/(search|item)\//.test(route.path))

// The record type of the page. The menu marks it on item pages too, whose type is only
// known once the item is loaded.
const currentTable = computed(() => {
  const searchTable = route.path.match(/\/search\/(\w+)\/query/)?.[1]
  if (searchTable) return searchTable
  return /\/item\/[^/]+\/?$/.test(route.path) ? currentRecordStore.table : null
})

onMounted(() => {
  $wikibase.$oauth.autoLoginByCookie()
  window.addEventListener('keydown', keyDownHandler)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', keyDownHandler)
})

function keyDownHandler (event) {
  // On desktop the menu is part of the page: there Escape only closes dropdowns.
  if (event.code === 'Escape' && mdAndDown.value) {
    drawer.value = false
  }
  if (event.code === 'F1') {
    drawer.value = !drawer.value
  }
}

function login () {
  previousPathCookie.value = route.path
  $wikibase.$oauth.step1()
}

function logout () {
  authStore.logout()
  $notification.success(t('auth.logout.success'))
  oauthCookie.value = null
}
</script>

<style scoped>
.wordmark {
  flex: none;
  margin-inline-start: 8px;
  padding: 4px 8px;
  font-family: var(--v-font-heading);
  font-size: 1.875rem;
  line-height: 1;
  color: #fff;
  text-decoration: none;
}

.site-bar :deep(.v-toolbar__content) {
  gap: 4px;
  padding-inline: 8px 12px;
}

.site-bar :deep(.v-btn) {
  margin: 0;
}

.site-bar__search {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
}

.site-bar__action {
  font-size: 1rem;
}

.site-nav {
  border-inline-end-color: var(--pb-line);
}

.site-nav :deep(.v-list) {
  padding: 12px;
}

.site-nav :deep(.v-list-item) {
  min-height: 38px;
  margin-bottom: 1px;
  padding-inline: 12px;
}

.site-nav :deep(.v-list-item__prepend > .v-icon) {
  margin-inline-end: 12px;
  font-size: 20px;
  color: var(--pb-ink-soft);
  opacity: 1;
}

.site-nav :deep(.v-list-item__prepend > .v-list-item__spacer) {
  width: 0;
}

.site-nav :deep(.v-list-item-title) {
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.35;
}

.site-nav :deep(.v-list-item--active:not(.v-list-group__header)) {
  color: var(--pb-rubric);
  background-color: var(--pb-wash);
}

.site-nav :deep(.v-list-item--active:not(.v-list-group__header) > .v-list-item__overlay) {
  opacity: 0;
}

.site-nav :deep(.v-list-item--active:not(.v-list-group__header) .v-list-item-title) {
  font-weight: 600;
}

.site-nav :deep(.v-list-item--active:not(.v-list-group__header) .v-icon) {
  color: var(--pb-rubric);
}

.site-nav :deep(.v-list-subheader) {
  min-height: 32px;
  margin-top: 12px;
  padding-inline: 12px !important;
  font-size: .9375rem;
  font-weight: 600;
  color: var(--pb-ink);
  opacity: 1;
}

.site-nav__group {
  margin-top: 12px;
}

.site-nav__group :deep(.v-list-group__items .v-list-item) {
  padding-inline-start: 44px !important;
}

/* On a laptop the entries get closer, so that the whole menu is in view. */
@media (pointer: fine) and (max-height: 880px) {
  .site-nav :deep(.v-list-item) {
    min-height: 35px;
    margin-top: 0;
  }
}

@media (max-width: 599px) {
  .wordmark {
    margin-inline-start: 0;
    padding-inline: 4px;
    font-size: 1.625rem;
  }

  .site-bar :deep(.v-toolbar__content) {
    gap: 0;
    padding-inline: 4px;
  }
}
</style>
