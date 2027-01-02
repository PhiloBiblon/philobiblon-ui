<template>
  <v-alert type="error" variant="tonal" density="compact">
    <div class="d-flex flex-wrap align-center justify-space-between ga-3">
      {{ t('messages.error.sparql_failed') }}
      <v-btn variant="outlined" size="small" @click="emit('retry')">
        {{ t('common.retry') }}
      </v-btn>
    </div>
  </v-alert>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const emit = defineEmits(['retry'])

const { t } = useI18n()
</script>
