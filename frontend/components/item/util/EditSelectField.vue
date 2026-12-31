<template>
  <v-autocomplete
    ref="autocomplete"
    v-model="currentText"
    :items="options"
    item-value="id"
    item-title="label"
    return-object
    required
    single-line
    density="compact"
    :no-data-text="props.errorText || noDataText({ search, loading: props.loading })"
    v-bind="$attrs"
    @blur="blur"
    @focus="focus"
    @update:model-value="onchange"
    @update:search="onSearch"
  >
    <template #item="{ props: itemProps, item }">
      <v-list-item v-bind="itemProps" :title="item.label">
        <template v-if="item.description" #subtitle>{{ item.description }}</template>
      </v-list-item>
    </template>
    <template #append-inner>
      <item-util-action-button v-if="isEditable && focussed && props.save" icon="mdi-check" :label="t('common.save')" @click.stop="edit" />
      <item-util-action-button v-if="focussed" icon="mdi-close" :label="t('common.cancel')" @click.stop="restore" />
      <item-util-action-button v-if="isRemovable && focussed" icon="mdi-trash-can-outline" :label="t('common.remove')" @click.stop="deleteValue" />
    </template>
  </v-autocomplete>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  value: { type: Object, default: null },
  options: { type: Array, default: () => [] },
  save: { type: Function, default: null },
  delete: { type: Function, default: null },
  mode: { type: String, default: 'edit' },
  // The parent is fetching options for the typed text.
  loading: { type: Boolean, default: false },
  // Shown as the dropdown's no-data text instead of the usual one (e.g. the options query failed).
  errorText: { type: String, default: null }
})

const emit = defineEmits(['on-blur', 'new-value', 'input', 'update-options'])

const { $notification } = useNuxtApp()
const { t } = useI18n()
const { notifyError } = useNotifyError()
const { noDataText } = useNoDataText()

const autocomplete = ref(null)
const search = ref('')
const currentText = ref(null)
const consolidatedText = ref(null)
const consolidatedOptions = ref([])
const focussed = ref(false)

const isEditable = computed(() => props.mode === 'edit')
const isRemovable = computed(() => isEditable.value && !!props.delete)

watch(() => props.value, (newValue, _oldValue) => {
  currentText.value = newValue
  consolidatedText.value = currentText.value ? { ...currentText.value } : null
})

onMounted(() => {
  if (props.value) {
    currentText.value = props.value
  } else if (props.options && props.options.length > 0) {
    currentText.value = { ...props.options[0] }
  } else {
    currentText.value = null
  }
  consolidatedText.value = currentText.value ? { ...currentText.value } : null
  consolidatedOptions.value = JSON.parse(JSON.stringify(props.options))
})

function onchange () {
  focussed.value = true
  emit('new-value', currentText.value)
}

function onSearch (value) {
  search.value = value
  emit('input', value)
}

function focus () {
  focussed.value = true
}

function blur () {
  focussed.value = false
  if (isEditable.value) {
    restore()
  }
  emit('on-blur', currentText.value)
}

async function edit () {
  if (!props.save) {
    return
  }
  if (currentText.value && (!consolidatedText.value || currentText.value.id !== consolidatedText.value.id)) {
    await props.save(currentText.value, consolidatedText.value)
      .then((response) => {
        if (response) {
          if (!response.success) {
            throw new Error(response.info)
          }
          consolidatedText.value = currentText.value
          $notification.success(t('messages.success.updated'))
          autocomplete.value?.blur?.()
        }
      })
      .catch((error) => {
        notifyError(error)
      })
  } else if (!currentText.value) {
    $notification.error(t('messages.error.inputs.fill'))
  }
}

function restore () {
  currentText.value = consolidatedText.value
  // Only set and emit non-empty option array
  if (currentText.value && (typeof currentText.value === 'string' ? currentText.value.trim() : true)) {
    consolidatedOptions.value = [currentText.value]
  } else {
    consolidatedOptions.value = []
  }
  emit('update-options', consolidatedOptions.value)
  autocomplete.value?.blur?.()
}

async function deleteValue () {
  if (!props.delete) {
    return
  }
  await props.delete()
    .then((response) => {
      if (response) {
        if (!response.success) {
          throw new Error(response.info)
        }
        $notification.success(t('messages.success.deleted'))
      }
    })
    .catch((error) => {
      notifyError(error)
    })
}
</script>

<style scoped>
:deep(.v-input__details) {
  display: none;
}
</style>
