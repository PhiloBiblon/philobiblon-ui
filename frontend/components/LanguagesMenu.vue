<template>
  <v-menu location="bottom end">
    <template #activator="{ props: activatorProps }">
      <v-btn
        v-bind="activatorProps"
        class="language-btn"
        append-icon="mdi-chevron-down"
        :aria-label="`${t('common.language_selector')}: ${currentLanguage?.name} (${locale})`"
      >
        <span class="d-none d-sm-inline">{{ currentLanguage?.name }}</span>
        <span class="d-sm-none text-uppercase">{{ locale }}</span>
      </v-btn>
    </template>
    <v-list>
      <v-list-item
        v-for="language in languages"
        :key="language.locale"
        :active="language.locale === locale"
        :lang="language.locale"
        :title="language.name"
        color="primary"
        @click="setLocale(language.locale)"
      />
    </v-list>
  </v-menu>
</template>

<script setup>
import { computed } from 'vue'

const { locale, setLocale, t } = useI18n()

const languages = [
  { locale: 'ca', name: 'Català' },
  { locale: 'es', name: 'Español' },
  { locale: 'en', name: 'English' },
  { locale: 'gl', name: 'Galego' },
  { locale: 'pt', name: 'Português' }
]

const currentLanguage = computed(() => languages.find(language => language.locale === locale.value))
</script>

<style scoped>
.language-btn {
  min-width: 0;
  padding-inline: 10px;
  font-size: 1rem;
}
</style>
