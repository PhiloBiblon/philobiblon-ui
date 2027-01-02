<template>
  <div>
    <item-value-base :claim="claim" :value="value" :label="label" type="qualifier" @delete-qualifier="emit('delete-qualifier', $event)" />
  </div>
</template>

<script setup>
defineProps({
  value: { type: Object, default: null },
  claim: { type: Object, default: null },
  label: { type: String, default: null }
})

const emit = defineEmits(['delete-qualifier'])
</script>
