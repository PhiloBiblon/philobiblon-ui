<template>
  <v-text-field variant="outlined" density="compact" hide-details :label="label" v-bind="$attrs">
    <template #append-inner>
      <search-util-help-tooltip :text="hint" :label="label" />
    </template>
  </v-text-field>
</template>

<script setup>
defineOptions({ inheritAttrs: false })

defineProps({
  label: { type: String, default: '' },
  hint: { type: String, default: '' }
})
</script>
