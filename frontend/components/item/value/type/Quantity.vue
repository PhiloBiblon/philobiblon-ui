<template>
  <div>
    <template v-if="!isEditing">
      {{ valueToView.value.amount }} <item-util-view-text-lang :value="unitLabel" />
    </template>
    <div v-else class="field-pair">
      <item-util-edit-text-field
        class="field-pair__main"
        :label="t('common.amount')"
        :value="valueToView_.value.amount"
        :save="editAmount"
        :delete="deleteValue"
        :mode="mode"
        @new-value="newDateValue"
        @on-blur="emit('on-blur', $event)"
      />
      <item-util-edit-select-field
        class="field-pair__main"
        :label="t('common.unit')"
        :value="selectedUnit"
        :save="editUnit"
        :options="unitOptions"
        :mode="mode"
        :filter="acceptAll"
        :loading="searchingUnit"
        @update-options="unitOptions = $event"
        @input="oninput($event)"
        @new-value="newUnitValue"
        @on-blur="emit('on-blur', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  valueToView: { type: Object, default: null },
  save: { type: Function, default: null },
  delete: { type: Function, default: null },
  mode: { type: String, default: 'edit' }
})

const emit = defineEmits(['on-blur', 'new-value'])

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()

const valueToView_ = reactive(getInitialValue())
const newValue_ = reactive({ amount: null, unit: null })
const unitItemId = ref(null)
const unitLabel = ref(null)
const selectedUnit = ref(null)
const unitOptions = ref([])
const searchingUnit = ref(false)
let lastRequestId = 0

const isEditing = useItemEditing()

onMounted(async () => {
  if (valueToView_?.value?.unit) {
    unitItemId.value = extractItemNumber(valueToView_.value.unit)
    if (unitItemId.value !== '1') {
      try {
        const entity = await $wikibase.getEntity(unitItemId.value, locale.value)
        unitLabel.value = $wikibase.getValueByLang(entity.labels, locale.value)
      } catch (error) {
        // The amount alone would mislead: show at least the id of its unit
        console.error(error)
        unitLabel.value = { value: unitItemId.value, language: locale.value }
      }
      setUnitOptions()
    }
  }
})

function getInitialValue () {
  const initialValue = { ...props.valueToView }
  if (!initialValue.value) {
    initialValue.value = { amount: '', unit: '' }
  }
  return initialValue
}

function newDateValue (value) {
  newValue_.amount = value
  emit('new-value', newValue_)
}

function newUnitValue (value) {
  newValue_.unit = value.concepturi
  emit('new-value', newValue_)
}

function extractItemNumber (url) {
  return url.substring(url.lastIndexOf('/') + 1)
}

function editUnit (newUnit) {
  const oldUnit = valueToView_.value.unit
  valueToView_.value.unit = newUnit.concepturi
  return props.save(getQuantityValue(valueToView_.value, { amount: valueToView_.value.amount, unit: oldUnit }))
}

function editAmount (newAmount, oldValue) {
  valueToView_.value.amount = newAmount
  return props.save(getQuantityValue(valueToView_.value, oldValue))
}

function getQuantityValue (newValue, oldValue) {
  return {
    validation: { valid: true },
    values: { oldValue, newValue }
  }
}

// Flag set synchronously on input so the dropdown never shows "no data" before
// the request starts; only the latest request is allowed to clear it.
function oninput (e) {
  const requestId = ++lastRequestId
  searchingUnit.value = !!e
  if (e) { handleSearchChange(e, requestId) }
}

async function handleSearchChange (value, requestId) {
  try {
    const search = await $wikibase.searchEntityByName(value, locale.value, locale.value)
    if (requestId !== lastRequestId) { return }
    unitOptions.value = search?.length ? search : []
  } finally {
    if (requestId === lastRequestId) { searchingUnit.value = false }
  }
}

function setUnitOptions () {
  const option = {
    id: unitItemId.value,
    label: unitLabel.value.value
  }
  unitOptions.value = [option]
  selectedUnit.value = option
}

function deleteValue () {
  return props.delete()
}

function acceptAll () {
  return true
}
</script>
