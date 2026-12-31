<template>
  <div>
    <template v-if="!isEditing">
      <item-util-image-preview
        v-if="valueToView.thumbUrl"
        :src="valueToView.thumbUrl"
        :srcset="srcset"
        :href="imageLink"
        :alt="valueToView.fileName"
        :metadata="metadata"
        :source-url="valueToView.descriptionurl"
      />
      <a
        v-else-if="valueToView.fileName"
        :href="valueToView.descriptionurl"
        target="_blank"
        rel="noopener"
      >{{ valueToView.fileName }}</a>
    </template>
    <item-util-edit-text-field
      v-else
      :key="valueToView.fileName"
      :label="label"
      :value="valueToView.fileName"
      :save="editValue"
      :delete="deleteValue"
      :mode="mode"
      @on-blur="emit('on-blur', $event)"
      @new-value="emit('new-value', $event)"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatImageMetadata, getImageLink } from '~/service/images'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  label: { type: String, default: null },
  valueToView: { type: Object, default: null },
  save: { type: Function, default: null },
  delete: { type: Function, default: null },
  mode: { type: String, default: 'edit' }
})

const emit = defineEmits(['on-blur', 'new-value'])

const { locale } = useI18n()
const { notifyError } = useNotifyError()

const isEditing = useItemEditing()
const imageLink = computed(() => getImageLink(props.valueToView))
const srcset = computed(() => props.valueToView.thumbUrl2x ? `${props.valueToView.thumbUrl2x} 2x` : '')
const metadata = computed(() => formatImageMetadata(props.valueToView, locale.value))

function editValue (newValue, oldValue) {
  return props.save(getWikiBaseImageValue(newValue, oldValue))
    .then(result => result)
    .catch((error) => {
      notifyError(error)
    })
}

function getWikiBaseImageValue (newValue, oldValue) {
  return {
    validation: { valid: true },
    values: { newValue, oldValue }
  }
}

function deleteValue () {
  return props.delete()
}
</script>
