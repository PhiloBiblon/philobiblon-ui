<template>
  <v-app>
    <main class="error-page">
      <p class="error-page__name"><b>Philo</b>Biblon</p>
      <h1 class="section-heading">{{ title }}</h1>
      <v-btn color="primary" variant="flat" size="large" class="mt-6" @click="goHome">
        {{ t('error.home') }}
      </v-btn>
    </main>
  </v-app>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  error: {
    type: Object,
    default: null
  }
})

// No component has set up i18n here: the page replaces the whole application.
const { $i18n } = useNuxtApp()
const t = key => $i18n.t(key)

const title = computed(() => props.error?.statusCode === 404
  ? t('error.not_found')
  : t('messages.error.something_went_wrong'))

useHead({ title })

function goHome () {
  clearError({ redirect: '/' })
}
</script>

<style scoped>
.error-page {
  width: min(560px, 100%);
  margin-inline: auto;
  padding: 15vh 24px;
}

.error-page__name {
  margin-bottom: 32px;
  font-family: var(--v-font-heading);
  font-size: 1.875rem;
  line-height: 1;
  color: var(--pb-rubric);
}
</style>
