<template>
  <div class="qualifier-create">
    <div v-for="(qualifier, key) in qualifiers" v-show="!qualifier.hidden" :key="key" class="entry">
      <div class="entry__property">
        <span v-if="qualifier.default">{{ qualifier.property?.label }}</span>
        <v-autocomplete
          v-else
          v-model="qualifier.property"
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
      </div>
      <item-value-base
        v-if="claim?.mainsnak?.property || qualifier.default"
        :key="`${qualifier.property?.id ?? qualifier.property}-${key}`"
        class="entry__value"
        :label="t('common.value')"
        :claim="claim"
        :value="qualifier"
        type="qualifier"
        mode="creation"
        :parent-property-id="claim?.mainsnak?.property ?? null"
        @on-blur="onNewValue($event, qualifier)"
        @new-value="onNewValue($event, qualifier)"
      />
      <div class="entry__actions">
        <item-util-action-button
          v-if="allowCreateQualifier(qualifier)"
          icon="mdi-check"
          :label="t('common.save')"
          @click.stop="createQualifier(key)"
        />
        <item-util-action-button
          v-if="claim"
          icon="mdi-trash-can-outline"
          :label="t('common.remove')"
          @click.stop="removeQualifier(key)"
        />
      </div>
    </div>
    <item-util-add-button v-if="isAllowedAddQualifier" size="small" @click="addQualifier">
      {{ t('common.add_qualifier') }}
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
  claim: { type: Object, default: null },
  initialQualifiers: { type: Array, default: null },
  forCreate: { type: Boolean, default: false },
  table: { type: String, default: null }
})

const emit = defineEmits(['update-qualifiers', 'create-qualifier'])

const { $notification, $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const { createRowSearch } = usePropertySearch()
const authStore = useAuthStore()

const properties = reactive([])
const qualifiers = reactive([])
const propertyValues = reactive([])
const propertySearch = reactive([])
const { noDataText } = useNoDataText()
const rowSearch = createRowSearch(() => props.table, (index, result) => {
  properties[index] = result
  propertySearch[index] = { ...propertySearch[index], loading: false }
})

const isAllowedAddQualifier = computed(() => props.claim && props.claim.mainsnak.property !== WikibaseService.PROPERTY_NOTES)

if (props.initialQualifiers) {
  props.initialQualifiers.forEach((qualifier, index) => {
    properties[index] = [qualifier.property]
    // Clone qualifier and its nested datavalue to prevent prop mutations
    const clonedQualifier = { ...qualifier }
    if (qualifier.datavalue) {
      clonedQualifier.datavalue = { ...qualifier.datavalue }
    }
    qualifiers.push(clonedQualifier)
  })
}

watch(qualifiers, (val) => {
  if (!props.claim || props.forCreate) {
    emit('update-qualifiers', val)
  }
}, { deep: true })

function allowCreateQualifier (qualifier) {
  const propertyId = qualifier.property?.id || qualifier.property
  return props.claim && !props.forCreate && propertyId && !isEmptyValue(qualifier.datavalue?.value)
}

function onNewValue (event, qualifier) {
  qualifier.datavalue.value = event
}

async function onChangeProperty (event, index) {
  const qualifier = qualifiers[index]
  if (event) {
    qualifier.datatype = event.datatype
    qualifier.datavalue = { value: null }
    const altLabel = await $wikibase.getEntityLabel(props.table, event.id, locale.value)
    qualifier.property = { id: event.id, label: altLabel?.value ?? event.label, datatype: event.datatype }
  } else {
    qualifier.property = null
    qualifier.datatype = null
    qualifier.datavalue = { value: null }
  }
}

function addQualifier () {
  qualifiers.push({
    property: null,
    datatype: null,
    datavalue: { value: null }
  })
}

function removeQualifier (index) {
  qualifiers.splice(index, 1)
  properties.splice(index, 1)
  propertySearch.splice(index, 1)
  propertyValues.splice(index, 1)
  rowSearch.remove(index)
}

function onInput (value, index) {
  propertySearch[index] = { search: value, loading: !!value }
  rowSearch.search(value, index)
}

async function createQualifier (index) {
  const qualifier = qualifiers[index]
  const propertyId = qualifier.property?.id || qualifier.property
  await $wikibase.getWbEdit().qualifier.set({
    guid: props.claim.id,
    value: qualifier.datavalue.value.id ?? qualifier.datavalue.value,
    property: propertyId
  }, authStore.requestConfig).then((res) => {
    if (res.success) {
      updateQualifiers(res.claim.qualifiers[propertyId])
      removeQualifier(index)
      $notification.success(t('messages.success.updated'))
    } else {
      throw res
    }
  }).catch((error) => {
    notifyError(error)
  })
}

function updateQualifiers (qs) {
  emit('create-qualifier', qs)
}

function acceptAll () {
  return true
}
</script>
