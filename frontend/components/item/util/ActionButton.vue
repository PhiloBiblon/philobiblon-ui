<template>
  <v-tooltip :text="label" location="top">
    <template #activator="{ props: tooltipProps }">
      <v-btn
        v-bind="mergeProps($attrs, tooltipProps)"
        :icon="icon"
        variant="text"
        density="compact"
        class="action-btn"
        :aria-label="label"
      />
    </template>
  </v-tooltip>
</template>

<script setup>
import { mergeProps } from 'vue'

defineOptions({ inheritAttrs: false })

defineProps({
  icon: { type: String, required: true },
  label: { type: String, required: true }
})
</script>

<style scoped>
.action-btn {
  width: 32px;
  height: 32px;
  color: var(--pb-ink-soft);
}

.action-btn:hover {
  color: var(--pb-rubric);
}

.action-btn :deep(.v-icon) {
  font-size: 21px;
}
</style>
