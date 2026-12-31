<template>
  <div>
    <div v-for="(claim, key) in claims" :key="key" class="added-value">
      <div class="entry entry--value">
        <item-value-base
          :key="`${claim.value}-${key}`"
          class="entry__value"
          :label="t('common.value')"
          :value="claim"
          type="claim"
          mode="creation"
          @on-blur="updateClaimValue($event, key)"
          @new-value="updateClaimValue($event, key)"
        />
        <div class="entry__actions">
          <item-util-action-button
            v-if="!forCreate"
            :disabled="!claim?.datavalue?.value"
            icon="mdi-check"
            :label="t('common.save')"
            @click.stop="createClaim(key)"
          />
          <item-util-action-button
            icon="mdi-trash-can-outline"
            :label="t('common.remove')"
            @click.stop="removeClaim(key)"
          />
        </div>
      </div>
      <div class="value-tools">
        <item-qualifier-create
          :key="`${key}-qualifiers`"
          :claim="claim"
          :for-create="forCreate"
          :table="table"
          :initial-qualifiers="claim.qualifiers"
          @update-qualifiers="updateQualifiers($event, key)"
        />
        <item-util-disclosure :label="t('common.reference_count', claim.references?.length ?? 0)">
          <item-reference-create
            :key="`${key}-references`"
            :claim="claim"
            :for-create="forCreate"
            :table="table"
            :initial-references="claim.references"
            @update-references="updateReferences($event, key)"
          />
        </item-util-disclosure>
      </div>
    </div>
    <item-util-add-button size="small" @click.stop="addClaim">
      {{ t('common.add_value') }}
    </item-util-add-button>
  </div>
</template>

<script setup>
import { onMounted, reactive } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'
import { isBlankMonolingual } from '~/service/item-forms/emptyValue.js'

const props = defineProps({
  item: { type: Object, default: null },
  value: { type: Object, default: null },
  forCreate: { type: Boolean, default: false },
  defaultValue: { type: Object, default: null },
  table: { type: String, default: null }
})

const emit = defineEmits(['update-claims-values', 'create-claim'])

const { $notification, $wikibase } = useNuxtApp()
const { t } = useI18n()
const { notifyError } = useNotifyError()
const { groupByProperty } = useQualifierGrouping()
const authStore = useAuthStore()

const items = reactive({})
const claims = reactive({})

onMounted(() => {
  if (props.defaultValue && !props.forCreate) {
    const newKey = `P${Date.now()}`
    claims[newKey] = {
      property: props.value.property,
      datatype: props.value.datatype,
      datavalue: { value: props.defaultValue },
      mainsnak: { property: props.value.property },
      qualifiers: [],
      references: []
    }
  }
})

// Entities are stored by id; a monolingual value without text (language picked first)
// counts as empty, so it neither enables save nor reaches wikibase-edit.
function normalizeValue (value) {
  if (value && typeof value === 'object' && 'id' in value) return value.id ?? null
  return isBlankMonolingual(value) ? null : value
}

function addClaim () {
  const newKey = `P${Date.now()}`
  const { property, datatype } = props.value
  claims[newKey] = {
    property,
    datatype,
    datavalue: { value: null, default: false },
    mainsnak: { property },
    qualifiers: [],
    references: []
  }

  if (props.forCreate) {
    emit('update-claims-values', claims)
  }
}

function removeClaim (key) {
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  delete claims[key]
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  delete items[key]

  if (props.forCreate) {
    emit('update-claims-values', claims)
  }
}

function updateClaimValue (value, key) {
  claims[key].datavalue.value = normalizeValue(value)

  if (props.forCreate) {
    emit('update-claims-values', claims)
  }
}

function updateQualifiers (data, key) {
  claims[key].qualifiers = data.map((qualifier) => {
    if (!props.forCreate) {
      const propertyId = qualifier?.property?.id || qualifier?.property
      return { property: propertyId, value: qualifier?.datavalue?.value?.id ?? qualifier.datavalue?.value }
    } else {
      return qualifier
    }
  })

  if (props.forCreate) {
    emit('update-claims-values', claims)
  }
}

function updateReferences (data, key) {
  claims[key].references = data.map((reference) => {
    if (!props.forCreate) {
      const propertyId = reference?.property?.id || reference?.property
      return { property: propertyId, value: reference?.datavalue?.value?.id ?? reference.datavalue?.value }
    } else {
      return reference
    }
  })

  if (props.forCreate) {
    emit('update-claims-values', claims)
  }
}

async function createClaim (index) {
  const claim = claims[index]
  const raw = claim?.datavalue?.value
  const value = raw && typeof raw === 'object' && 'id' in raw ? raw.id ?? null : raw
  if (value == null) {
    return
  }

  const formattedQualifiers = groupByProperty(claim.qualifiers, q => q.property, q => q.value)

  const formattedReferences = (claim.references || [])
    .filter(r => r.property && r.value)
    .map(({ property: p, value: v }) => ({ [p]: v }))

  try {
    const res = await $wikibase.getWbEdit().claim.create({
      value,
      id: props.item.id,
      property: props.value.property,
      qualifiers: Object.keys(formattedQualifiers).length ? formattedQualifiers : undefined,
      references: formattedReferences.length ? formattedReferences : undefined
    }, authStore.requestConfig)
    if (res.success) {
      $notification.success(t('messages.success.updated'))
      updateClaims(res)
    } else {
      throw res
    }
    return res
  } catch (error) {
    notifyError(error)
  }
}

function updateClaims (res) {
  emit('create-claim', { claim: res.claim, property: props.value.property })
}
</script>

<style scoped>
.added-value {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dotted var(--pb-line-strong);
}
</style>
