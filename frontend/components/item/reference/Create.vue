<template>
  <div>
    <div v-for="(reference, key) in references" :key="key" class="entry">
      <template v-if="isConfirmed(reference)">
        <span class="entry__property">{{ reference.property?.label }}</span>
        <span class="entry__value">{{ resolvedValues[key]?.value ?? reference.datavalue?.value?.label ?? reference.datavalue?.value }}</span>
        <div class="entry__actions">
          <item-util-action-button icon="mdi-trash-can-outline" :label="t('common.remove')" @click.stop="removeReference(key)" />
        </div>
      </template>
      <template v-else>
        <v-autocomplete
          v-model="reference.property"
          class="entry__property"
          :label="t('common.property')"
          required
          return-object
          :items="properties[key]"
          item-title="label"
          item-value="id"
          density="compact"
          single-line
          hide-details
          :custom-filter="acceptAll"
          :no-data-text="noDataText(propertySearch[key])"
          @update:model-value="onChangeProperty($event, key)"
          @update:search="onInput($event, key)"
        />
        <div class="entry__value">
          <item-value-base
            v-if="reference.property"
            :key="`${key}-${reference.property?.id ?? reference.property}`"
            :label="t('common.value')"
            :claim="claim"
            :value="reference"
            type="reference"
            mode="creation"
            @new-value="onNewValue($event, reference)"
          />
        </div>
        <div class="entry__actions">
          <item-util-action-button
            v-if="allowCreateReference(reference) || allowConfirmReference(reference)"
            icon="mdi-check"
            :label="t('common.save')"
            @click.stop="allowConfirmReference(reference) ? confirmReference(key) : createReference(key)"
          />
          <item-util-action-button
            v-if="claim"
            icon="mdi-trash-can-outline"
            :label="t('common.remove')"
            @click.stop="removeReference(key)"
          />
        </div>
      </template>
    </div>
    <item-util-add-button v-if="isAllowedAddReference" size="small" @click="addReference">
      {{ !value ? t('common.add_reference') : t('common.add') }}
    </item-util-add-button>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'
import { WikibaseService } from '~/service/wikibase.service'
import { isEmptyValue } from '~/service/item-forms/emptyValue.js'

const props = defineProps({
  claim: { type: Object, required: true },
  value: { type: Object, default: null },
  table: { type: String, default: null },
  initialReferences: { type: Array, default: null },
  forCreate: { type: Boolean, default: false }
})

const emit = defineEmits(['update-references', 'create-reference'])

const { $notification, $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const { createRowSearch } = usePropertySearch()
const authStore = useAuthStore()

const properties = reactive([])
const references = reactive([])
const propertyValues = reactive([])
const resolvedValues = reactive([])
const propertySearch = reactive([])
const { noDataText } = useNoDataText()
const rowSearch = createRowSearch(() => props.table, (index, result) => {
  properties[index] = result
  propertySearch[index] = { ...propertySearch[index], loading: false }
})

const isAllowedAddReference = computed(() => props.claim && props.claim.mainsnak.property !== WikibaseService.PROPERTY_NOTES)

if (props.initialReferences) {
  props.initialReferences.forEach((reference, index) => {
    properties[index] = [reference.property]
    // Clone reference and its nested datavalue to prevent prop mutations
    const clonedReference = { ...reference }
    if (reference.datavalue) {
      clonedReference.datavalue = { ...reference.datavalue }
    }
    references.push(clonedReference)
  })
}

watch(references, (val) => {
  if (!props.claim?.id || props.forCreate) {
    emit('update-references', val)
  }
}, { deep: true })

function hasReferenceValue (reference) {
  const propertyId = reference.property?.id || reference.property
  return !!propertyId && !isEmptyValue(reference.datavalue?.value)
}

function allowCreateReference (reference) {
  return props.claim?.id && !props.forCreate && hasReferenceValue(reference)
}

function allowConfirmReference (reference) {
  return props.forCreate && hasReferenceValue(reference)
}

function isConfirmed (reference) {
  return props.forCreate && !!reference.confirmed
}

async function confirmReference (index) {
  const reference = references[index]
  const propertyId = reference.property?.id ?? reference.property
  try {
    const resolved = await $wikibase.getWbValue(propertyId, reference.datatype, reference.datavalue.value, locale.value)
    const currentIndex = references.indexOf(reference)
    if (currentIndex === -1) {
      // The reference row was removed while this lookup was in flight.
      return
    }
    resolvedValues[currentIndex] = resolved
    reference.confirmed = true
  } catch (error) {
    notifyError(error)
  }
}

function onNewValue (event, reference) {
  reference.datavalue.value = event
}

async function onChangeProperty (event, index) {
  const reference = references[index]
  const requestId = (reference._changeToken || 0) + 1
  reference._changeToken = requestId
  if (event) {
    reference.datatype = event.datatype
    reference.datavalue = { value: null }
    const altLabel = await $wikibase.getEntityLabel(props.table, event.id, locale.value)
    if (reference._changeToken !== requestId || !references.includes(reference)) {
      // A newer property selection has since started, or the row was
      // removed while this lookup was in flight; don't let this stale
      // lookup overwrite it with a mismatched datatype/property pair.
      return
    }
    reference.property = { ...event, label: altLabel?.value ?? event.label }
  } else {
    reference.property = null
    reference.datatype = null
    reference.datavalue = { value: null }
  }
}

function addReference () {
  references.push({
    property: null,
    type: null,
    datavalue: { value: null }
  })
}

function removeReference (index) {
  references.splice(index, 1)
  properties.splice(index, 1)
  propertySearch.splice(index, 1)
  propertyValues.splice(index, 1)
  resolvedValues.splice(index, 1)
  rowSearch.remove(index)
}

function onInput (value, index) {
  propertySearch[index] = { search: value, loading: !!value }
  rowSearch.search(value, index)
}

async function createReference (index) {
  let data
  const reference = references[index]
  const propertyId = reference.property?.id ?? reference.property

  if (!props.value) {
    data = {
      guid: props.claim.id,
      value: reference.datavalue.value.id ?? reference.datavalue.value,
      property: propertyId
    }
  } else {
    const values = {
      ...props.value.snaks,
      [propertyId]: [...(props.value.snaks[propertyId] || []), reference]
    }

    const formattedSnaks = Object.entries(values).reduce((acc, [key, vs]) => {
      acc[key] = vs.map(v => v.datavalue.value.id ?? v.datavalue.value)
      return acc
    }, {})
    data = {
      guid: props.claim.id,
      snaks: formattedSnaks,
      hash: props.value.hash,
      property: props.value.property
    }
  }

  await $wikibase.getWbEdit().reference.set(data, authStore.requestConfig)
    .then((res) => {
      if (res.success) {
        updateReferences(res.reference)
        removeReference(index)
        $notification.success(t('messages.success.updated'))
      } else {
        throw res
      }
    }).catch((error) => {
      notifyError(error)
    })
}

function updateReferences (reference) {
  emit('create-reference', reference)
}

function acceptAll () {
  return true
}
</script>
