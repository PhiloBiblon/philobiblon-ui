<template>
  <div>
    <template v-if="!isEditing">
      <a
        v-if="mapUrl"
        :href="mapUrl"
        target="_blank"
        rel="noopener"
      >{{ formattedValue }}</a>
      <span v-else>{{ formattedValue }}</span>
    </template>
    <div v-else class="d-flex align-center">
      <item-util-edit-text-field
        :label="label"
        :value="editText"
        :save="editValue"
        :delete="deleteValue"
        :mode="mode"
        @new-value="emit('new-value', parse($event))"
        @on-blur="emit('on-blur', parse($event))"
      />
      <item-util-action-button
        v-if="mapUrl"
        icon="mdi-map-marker-outline"
        :label="t('common.view_on_map')"
        :href="mapUrl"
        target="_blank"
        rel="noopener"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { coordinatesToText, formatCoordinates, getMapUrl, parseCoordinates } from '~/service/coordinates'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  label: { type: String, default: null },
  valueToView: { type: Object, default: null },
  type: { type: String, required: true },
  save: { type: Function, default: null },
  delete: { type: Function, default: null },
  mode: { type: String, default: 'edit' }
})

const emit = defineEmits(['on-blur', 'new-value'])

const { t } = useI18n()

// Full stored datavalue: qualifier updates match every field of the old value.
const storedValue = ref(props.valueToView?.value ?? null)

const isEditing = useItemEditing()
const formattedValue = computed(() => formatCoordinates(storedValue.value))
const editText = computed(() => coordinatesToText(storedValue.value))
const mapUrl = computed(() => getMapUrl(storedValue.value))

function parse (text) {
  return parseCoordinates(text, storedValue.value?.globe)
}

function editValue (text) {
  const oldValue = storedValue.value
  const parsed = parse(text)
  if (!parsed) {
    return props.save({
      validation: { valid: false, message: t('item.messages.invalid_coordinates') },
      values: { newValue: null, oldValue }
    })
  }
  const unchanged = oldValue &&
    parsed.latitude === oldValue.latitude &&
    parsed.longitude === oldValue.longitude
  const newValue = unchanged ? oldValue : parsed
  return Promise.resolve(props.save({
    validation: { valid: true, message: '' },
    values: { newValue, oldValue }
  })).then((response) => {
    if (response?.success) {
      storedValue.value = newValue
    }
    return response
  })
}

function deleteValue () {
  return props.delete()
}
</script>
