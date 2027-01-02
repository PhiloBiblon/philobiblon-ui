<template>
  <a v-if="valueToView.url" :href="valueToView.url" target="_blank" rel="noopener noreferrer">{{ valueToView.value }}</a>
  <span v-else>{{ valueToView.value }}</span>
</template>

<script setup>
// Values of a type that cannot be edited here (properties, map shapes…): shown the same in both modes.
defineOptions({ inheritAttrs: false })

defineProps({
  valueToView: { type: Object, default: null }
})
</script>
