<template>
  <div>
    <div v-for="(claim, key) in claims" v-show="!claim.hidden" :key="claim?.property?.id" class="statement">
      <div class="statement__property">
        <span v-if="claim.default">{{ claim.property?.label }}</span>
        <v-autocomplete
          v-else
          v-model="claim.property"
          required
          :items="properties[key]"
          item-title="label"
          return-object
          :aria-label="t('common.property')"
          :placeholder="t('common.property')"
          persistent-placeholder
          density="compact"
          hide-details
          :custom-filter="acceptAll"
          :no-data-text="noDataText(propertySearch[key])"
          @update:model-value="onChangeProperty($event, claim)"
          @update:search="onInput($event, key)"
        />
      </div>
      <div class="statement__values">
        <div class="entry entry--value">
          <item-value-base
            v-if="claim?.property?.id || claim.default"
            :key="`${claim.property?.id}-${key}`"
            class="entry__value"
            :label="t('common.value')"
            :claim="claim"
            :value="claim.value"
            type="claim"
            mode="creation"
            @new-value="onNewValue($event, claim)"
          />
          <div class="entry__actions">
            <item-util-action-button
              v-if="!forCreate"
              :disabled="!canCreate(key)"
              icon="mdi-check"
              :label="t('common.save')"
              @click.stop="addClaim(key)"
            />
            <item-util-action-button
              v-if="claim?.removable !== false && claim?.property?.id !== pbid"
              icon="mdi-trash-can-outline"
              :label="t('common.remove')"
              @click.stop="removeClaim(key)"
            />
          </div>
        </div>
        <div v-if="claim?.property?.id || claim.default" class="value-tools">
          <item-qualifier-create
            :key="claim?.property?.id"
            :claim="claim"
            :for-create="forCreate"
            :table="table"
            :initial-qualifiers="claim.qualifiers"
            @update-qualifiers="updateQualifiers($event, key)"
          />
          <item-util-disclosure :label="t('common.reference_count', claim.references?.length ?? 0)">
            <item-reference-create
              :key="claim?.property?.id"
              :claim="claim"
              :for-create="forCreate"
              :table="table"
              :initial-references="claim.references"
              @update-references="updateReferences($event, key)"
            />
          </item-util-disclosure>
        </div>
        <item-claim-add-value
          v-if="forCreate"
          :key="key"
          :item="item"
          :value="claim.value"
          :for-create="forCreate"
          :table="table"
          @update-claims-values="updateClaimValues($event, key)"
        />
      </div>
    </div>
    <item-util-add-button class="mt-2" @click="addNewClaim">
      {{ t('common.add_claim') }}
    </item-util-add-button>
  </div>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'
import { WikibaseService } from '~/service/wikibase.service'
import { isCompleteValue } from '~/service/item-forms/emptyValue.js'

const props = defineProps({
  item: { type: Object, default: null },
  initialClaims: { type: Array, default: null },
  forCreate: { type: Boolean, default: false },
  table: { type: String, default: null }
})

const emit = defineEmits(['update-claims'])

const { $notification, $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const { groupByProperty } = useQualifierGrouping()
const { createRowSearch } = usePropertySearch()
const authStore = useAuthStore()

const claims = reactive([])
const properties = reactive([])
const propertySearch = reactive([])
const { noDataText } = useNoDataText()
const rowSearch = createRowSearch(() => props.table, (index, result) => {
  properties[index] = result
  propertySearch[index] = { ...propertySearch[index], loading: false }
})

const pbid = computed(() => WikibaseService.PROPERTY_PBID)

watch(() => props.initialClaims?.length, () => {
  if (props.initialClaims) {
    props.initialClaims.forEach((claim) => {
      if (!claims.some(c => c.property?.id === claim.property?.id)) {
        properties[claims.length] = [claim.property]
        claims.push(claim)
      }
    })
  }
}, { immediate: true })

watch(claims, (newValue) => {
  if (props.forCreate) {
    emit('update-claims', newValue)
  }
}, { deep: true })

async function onChangeProperty (property, claim) {
  // Update the snak before any await: v-model has already changed claim.property, so the value
  // field (keyed by the property id) remounts on the next tick and reads property/datatype on
  // mount. Set after the await, it mounted with a null datatype and rendered nothing (#612).
  claim.value.datavalue.value = null
  claim.value.property = property?.id ?? null
  claim.mainsnak.property = property?.id ?? null
  claim.value.datatype = property?.datatype ?? null
  if (property) {
    const altLabel = await $wikibase.getEntityLabel(props.table, property.id, locale.value)
    // A newer selection was made while this label was loading: its fields are already set.
    if (claim.value.property !== property.id) return
    claim.property = { ...property, label: altLabel?.value ?? property.label }
  } else {
    claim.property = null
  }
}

function onNewValue (event, claim) {
  claim.value.datavalue.value = event
}

function canCreate (index) {
  const c = claims[index]
  const v = c?.value?.datavalue?.value

  const validSnak = s => s?.property && isCompleteValue(s?.value)

  return !!(c?.property && isCompleteValue(v) &&
    (c.qualifiers ?? []).every(validSnak) &&
    (c.references ?? []).every(validSnak))
}

function addNewClaim () {
  claims.push({
    default: false,
    value: {
      property: null,
      datatype: null,
      datavalue: { value: null }
    },
    claimsValues: [],
    mainsnak: { property: null },
    property: null,
    qualifiers: [],
    references: []
  })
}

function removeClaim (index) {
  claims.splice(index, 1)
  properties.splice(index, 1)
  propertySearch.splice(index, 1)
  rowSearch.remove(index)
}

function onInput (value, index) {
  propertySearch[index] = { search: value, loading: !!value }
  rowSearch.search(value, index)
}

function updateClaimValues (data, key) {
  claims[key].claimsValues = data
  emit('update-claims', claims)
}

async function addClaim (index) {
  if (claims[index]?.value?.datavalue?.value) {
    return await createClaim(index).then((res) => {
      if (res.success) {
        updateClaims(res)
        removeClaim(index)
        $notification.success(t('messages.success.updated'))
      } else {
        throw res
      }
    }).catch((error) => {
      notifyError(error)
    })
  }
}

async function createClaim (index) {
  const { property, value, qualifiers: rawQualifiers, references: rawReferences } = claims[index]

  const formattedQualifiers = groupByProperty(rawQualifiers, q => q.property, q => q.value)

  const formattedReferences = (rawReferences || [])
    .filter(r => r.property && r.value)
    .map(({ property: p, value: v }) => ({ [p]: v }))

  return await $wikibase.getWbEdit().claim.create({
    id: props.item.id,
    property: property.id,
    value: value.datavalue.value.id ?? value.datavalue.value,
    qualifiers: Object.keys(formattedQualifiers).length ? formattedQualifiers : undefined,
    references: formattedReferences.length ? formattedReferences : undefined
  }, authStore.requestConfig)
}

function updateReferences (data, key) {
  claims[key].references = data.map((reference) => {
    if (!props.forCreate) {
      const propertyId = reference?.property?.id || reference?.property
      return {
        property: propertyId,
        value: reference?.datavalue?.value?.id ?? reference.datavalue?.value
      }
    } else {
      return reference
    }
  })
}

function updateQualifiers (data, key) {
  claims[key].qualifiers = data.map((qualifier) => {
    if (!props.forCreate) {
      const propertyId = qualifier?.property?.id || qualifier?.property
      return {
        property: propertyId,
        value: qualifier?.datavalue?.value?.id ?? qualifier.datavalue?.value
      }
    } else {
      return qualifier
    }
  })
}

function updateClaims (res) {
  emit('update-claims', {
    values: [res.claim],
    hasQualifiers: res.claim?.qualifiers,
    property: res.claim.mainsnak.property,
    datatype: res.claim.mainsnak.datatype,
    qualifiersOrder: res.claim['qualifiers-order'] ?? false
  })
}

function acceptAll () {
  return true
}
</script>
