<template>
  <div class="item-skeleton" role="status">
    <span class="d-sr-only">{{ t('item.loading') }}</span>
    <template v-if="header">
      <v-skeleton-loader type="text" width="180" class="item-skeleton__type" />
      <v-skeleton-loader type="heading, text" class="item-skeleton__title" />
    </template>
    <div v-for="n in 6" :key="n" class="statement">
      <v-skeleton-loader type="text" width="140" />
      <v-skeleton-loader :type="n % 3 ? 'text' : 'sentences'" />
    </div>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  header: { type: Boolean, default: true }
})

const { t } = useI18n()
</script>

<style scoped>
.item-skeleton {
  max-width: 860px;
}

.item-skeleton__type {
  margin-top: 24px;
}

.item-skeleton__title {
  margin-block: 16px 32px;
}

.item-skeleton :deep(.v-skeleton-loader__bone) {
  margin-inline: 0;
}
</style>
