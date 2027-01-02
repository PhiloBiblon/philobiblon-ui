<template>
  <item-util-disclosure :label="t('common.reference_count', references.length)">
    <item-reference-list
      v-for="reference in references"
      :key="`${reference.hash}-${references.length}`"
      :claim="claim"
      :value="reference"
      :table="table"
      @delete-reference="deleteReference($event)"
    />
    <item-reference-create
      v-if="isEditing"
      :claim="claim"
      :table="table"
      @create-reference="createReference($event)"
    />
  </item-util-disclosure>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  claim: { type: Object, required: true },
  table: { type: String, default: null }
})

const { t } = useI18n()

const references = ref([])

const isEditing = useItemEditing()

onMounted(() => {
  references.value = props.claim.references ?? []
})

function createReference (reference) {
  references.value.push(reference)
}

function deleteReference (data) {
  const findIndex = references.value.findIndex(item => item.hash === data.hash)
  if (findIndex !== -1) {
    references.value.splice(findIndex, 1)
  }
}
</script>
