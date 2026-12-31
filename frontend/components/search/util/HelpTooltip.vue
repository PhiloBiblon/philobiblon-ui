<template>
  <v-menu v-if="text" location="bottom end" open-on-hover :open-delay="250" :close-on-content-click="false">
    <template #activator="{ props: activatorProps }">
      <v-btn
        v-bind="activatorProps"
        icon="mdi-help-circle-outline"
        variant="text"
        size="small"
        class="help-btn"
        :aria-label="t('search.form.common.field_help', { field: label })"
        @mousedown.prevent
      />
    </template>
    <v-sheet class="field-help">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <span v-html="$sanitize(text)" />
    </v-sheet>
  </v-menu>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  text: { type: String, default: '' },
  // The field it explains
  label: { type: String, default: '' }
})

const { $sanitize } = useNuxtApp()
const { t } = useI18n()
</script>

<style scoped>
.help-btn {
  width: 32px;
  height: 32px;
  min-width: 0;
  color: var(--pb-ink-soft);
}

.help-btn :deep(.v-icon) {
  font-size: 19px;
}
</style>
