<template>
  <div>
    <item-value-base
      :claim="claim"
      :value="value"
      :label="label"
      type="reference"
      :reference="reference"
      @create-reference="emit('create-reference', $event)"
      @delete-reference="emit('delete-reference', $event)"
    />
  </div>
</template>

<script setup>
defineProps({
  claim: { type: Object, required: true },
  reference: { type: Object, required: true },
  value: { type: Object, required: true },
  label: { type: String, default: null }
})

const emit = defineEmits(['create-reference', 'delete-reference'])
</script>
