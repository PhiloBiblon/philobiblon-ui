<template>
  <div class="create">
    <v-alert
      v-if="!isUserLogged && initialClaimsLoaded"
      type="warning"
      class="mb-4"
      variant="tonal"
    >
      <div class="d-flex align-center justify-space-between flex-wrap ga-2">
        <span>{{ t('auth.session.expired') }}</span>
        <v-btn color="primary" variant="flat" @click="loginAgain">
          {{ t('auth.login.label') }}
        </v-btn>
      </div>
    </v-alert>
    <template v-if="isUserLogged || initialClaimsLoaded">
      <v-form ref="form" class="create__main">
        <v-text-field
          v-model="label"
          type="text"
          class="title-field"
          variant="outlined"
          hide-details
          :label="t('common.label')"
        />
        <v-text-field
          v-model="description"
          type="text"
          variant="outlined"
          hide-details
          :label="t('item.description')"
        />
        <v-text-field
          v-if="aliasValue"
          :model-value="aliasValue"
          type="text"
          variant="outlined"
          hide-details
          :label="t('item.alias')"
          readonly
        />
      </v-form>
      <v-alert v-if="!initialClaimsLoaded && !initialClaimsError" type="info" variant="tonal">
        {{ t('item.create.calculating_new_pbid') }}
      </v-alert>
      <item-util-load-error v-if="initialClaimsError" @retry="loadInitialClaims" />
      <item-claim-create
        v-if="initialClaimsLoaded"
        :for-create="true"
        :initial-claims="initialClaims"
        :table="table"
        @update-claims="updateClaims"
      />
      <!-- Kept in view: the form is long, and the reason that blocks it changes as it is filled -->
      <div class="create__actions">
        <span class="create__status" role="status">{{ createDisabledReason }}</span>
        <v-btn variant="text" size="large" @click="cancel">
          {{ t('common.cancel') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          size="large"
          :disabled="isCreateDisabled || !isUserLogged"
          @click="create"
        >
          {{ t('common.create') }}
        </v-btn>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'
import { applyClaimOverride, applyExtraClaimsOnSave, getDefaultDescription, planDefaultClaims } from '~/service/item-forms/engine.js'
import { isEmptyValue } from '~/service/item-forms/emptyValue.js'

const BIBLIOGRAPHY_LOCALE_MAP = { BETA: 'es', BITECA: 'ca', BITAGAP: 'pt' }

const props = defineProps({
  database: { type: String, required: true },
  table: { type: String, required: true }
})

const { $notification, $wikibase } = useNuxtApp()
const { t, locale, loadLocaleMessages } = useI18n()
const router = useRouter()
const route = useRoute()
const localePath = useLocalePath()
const authStore = useAuthStore()
const { notifyError } = useNotifyError()
const draft = useItemDraft(props.table)
const { groupByProperty } = useQualifierGrouping()
const itemForm = useItemForm()
const previousPathCookie = useCookie('previous-path', { path: '/', maxAge: 5 * 60 })

const label = ref('')
const initialClaimsLoaded = ref(false)
const initialClaimsError = ref(false)
const initialClaims = ref([])
const claims = ref([])
const description = ref('')

// Label, description and alias must always be tagged/generated under the
// bibliography's own language, not the interface locale — otherwise a BETA
// item created with the English/Galician UI would get them stored as
// "en"/"gl" instead of "es" (#552, #559).
const entityLocale = computed(() => BIBLIOGRAPHY_LOCALE_MAP[props.database] || locale.value)

const isUserLogged = computed(() => authStore.isLogged)
const createDisabledReason = computed(() => getCreateDisabledReason())
const isCreateDisabled = computed(() => !!createDisabledReason.value)
const pbid = computed(() => initialClaims.value.find(
  item => item.property.id === $wikibase.constructor.PROPERTY_PBID
)?.value)
const aliasValue = computed(() => {
  const val = pbid.value
  if (!val) return ''
  return typeof val === 'object' ? (val.datavalue?.value || '') : val
})

onMounted(() => {
  nextTick(() => {
    if (!isUserLogged.value || !props.database) {
      return router.push(localePath('/'))
    }
    const savedDraft = draft.load()
    if (savedDraft && savedDraft.database === props.database) {
      restoreDraft(savedDraft)
    } else {
      loadInitialClaims()
    }
  })
})

function restoreDraft (savedDraft) {
  label.value = savedDraft.label || ''
  description.value = savedDraft.description || ''
  initialClaims.value = savedDraft.initialClaims || []
  claims.value = generateClaimsData(initialClaims.value)
  initialClaimsLoaded.value = true
}

// Persist the in-progress form so it survives a session expiry + OAuth re-login.
function persistDraft () {
  if (!initialClaimsLoaded.value) return
  draft.save({
    database: props.database,
    label: label.value,
    description: description.value,
    initialClaims: initialClaims.value
  })
}

watch([label, description], persistDraft)

function loginAgain () {
  persistDraft()
  previousPathCookie.value = route.path
  $wikibase.$oauth.step1()
}

function cancel () {
  draft.clear()
  router.go(-1)
}

function getCreateDisabledReason () {
  const expectedLocale = BIBLIOGRAPHY_LOCALE_MAP[props.database]
  if (expectedLocale && ['es', 'ca', 'pt'].includes(locale.value) && locale.value !== expectedLocale) {
    return t('messages.error.inputs.language_mismatch')
  }

  // While the claims load, the label is empty too: report the load, not the label.
  if (!initialClaimsLoaded.value) {
    return t('messages.error.inputs.initial_claims')
  }

  // Required-field derivation, the "at least one of" bibid name group, the
  // manid P843-on-edition conditional, and the global P799 date-completeness
  // rule all live in service/item-forms/ now (#527) -- every table is
  // registered there. It runs before the label check: the label is generated
  // from the required fields, so a missing field also leaves the label empty,
  // and the reason must name the field, not the label (#614).
  const missingField = itemForm.validateRequired(props.table, initialClaims.value)
  if (missingField) {
    return missingField
  }

  // Fallback: the user cleared the label, or an async label is still being built.
  if (!label.value) {
    return t('messages.error.inputs.label')
  }

  return null
}

async function loadInitialClaims () {
  initialClaimsError.value = false
  let res
  try {
    res = await $wikibase.getTableLastItem(props.database, props.table)
  } catch (error) {
    console.error(error)
    initialClaimsError.value = true
    return
  }
  // No last item means the new PBID cannot be computed: the form stays blocked, same as a failed query.
  if (!res?.length || !res[0]) {
    initialClaimsError.value = true
    return
  }
  try {
    await getDefaultClaims(res[0].item_number)
    await setDefaultDescription()
    initialClaimsLoaded.value = true
  } catch (error) {
    notifyError(error)
  }
}

// @nuxtjs/i18n lazy-loads each locale's message bundle on demand: only the
// active UI locale (plus the "en" fallback) is guaranteed loaded. Requesting
// t(key, {}, { locale }) for the bibliography locale before it's loaded
// silently falls back to "en" text instead of throwing, so a BETA cnum item
// created with the English UI got English text stored under the "es" key.
// Force-load the target bundle first (#562).
async function setDefaultDescription () {
  const descriptionConfig = getDefaultDescription(itemForm.getItemForm(props.table))
  if (!descriptionConfig || description.value) return
  await loadLocaleMessages(entityLocale.value)
  if (description.value) return
  description.value = t(descriptionConfig.key, {}, { locale: entityLocale.value })
}

function getEntityLabel (entity) {
  const alt = $wikibase.getAlternativeLabel(props.table, entity, locale.value)
  return alt?.value || $wikibase.getValueByLang(entity.labels, locale.value)?.value || entity.id
}

function buildClaim (entity, qualifiers = [], value = null, removable = true) {
  return {
    default: true,
    removable,
    property: {
      label: getEntityLabel(entity),
      id: entity.id,
      datatype: entity.datatype
    },
    mainsnak: {
      property: entity.id
    },
    claimsValues: [],
    value: {
      property: entity.id,
      datatype: entity.datatype,
      datavalue: {
        default: true,
        value
      }
    },
    qualifiers
  }
}

function buildQualifier (_claim, qualifier) {
  return {
    default: true,
    property: {
      id: qualifier.id,
      label: getEntityLabel(qualifier),
      datatype: qualifier.datatype
    },
    datatype: qualifier.datatype,
    datavalue: {
      value: null
    }
  }
}

async function getDefaultClaims (itemNumber) {
  const form = itemForm.getItemForm(props.table)
  const wikiOrder = (await $wikibase.getClaimsOrderForNewItem(props.table)) || {}
  const plan = planDefaultClaims(form, {
    database: props.database,
    table: props.table,
    itemNumber,
    wikiOrder,
    now: new Date()
  })

  const entities = await $wikibase.getEntities(plan.propertyOrder, locale.value)
  const qualifiersArr = await $wikibase.getEntities(plan.qualifierPropertyIds, locale.value)

  Object.values(entities).forEach((entity) => {
    if (!isValidPropertyEntity(entity)) return

    const qualifiers = []
    wikiOrder[entity.id]?.forEach((property) => {
      if (isValidPropertyEntity(qualifiersArr[property])) {
        qualifiers.push(buildQualifier(entity, qualifiersArr[property]))
      }
    })

    const claim = buildClaim(entity, qualifiers, null)
    applyClaimOverride(claim, plan.overrides[entity.id], (qualifierPropertyId) => {
      const qualifierEntity = qualifiersArr[qualifierPropertyId]
      return isValidPropertyEntity(qualifierEntity) ? buildQualifier(entity, qualifierEntity) : null
    })

    initialClaims.value.push(claim)
  })

  initialClaims.value.sort((a, b) => {
    const ai = plan.propertyOrder.indexOf(a.property?.id)
    const bi = plan.propertyOrder.indexOf(b.property?.id)
    if (ai === -1 && bi === -1) return 0
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })
}

function isValidPropertyEntity (entity) {
  return entity?.title?.startsWith('Property:') && entity?.labels
}

function updateClaims (data) {
  initialClaims.value = data
  claims.value = generateClaimsData(data)
  labelGenerationPromise = generateLabelFromClaims()
  persistDraft()
}

function generateClaimsData (data) {
  const result = {}
  const extractValue = v => v?.datavalue?.value?.id ?? v?.datavalue?.value

  const formatQualifiers = (qualifiers) => groupByProperty(
    qualifiers, q => q.property?.id ?? q.property, q => extractValue(q)
  )

  const formatReferences = (references) => (references || [])
    .map(r => ({ propertyId: r.property?.id ?? r.property, value: extractValue(r) }))
    .filter(r => r.propertyId && !isEmptyValue(r.value))
    .map(r => ({ [r.propertyId]: r.value }))

  const createClaim = (val, qualifiers = {}, references = []) => ({
    value: extractValue(val),
    qualifiers,
    references
  })

  data.forEach((claim) => {
    if (claim.property) {
      const claimKey = claim?.property?.id

      result[claimKey] = result[claimKey] || []

      result[claimKey].push(createClaim(claim.value, formatQualifiers(claim.qualifiers), formatReferences(claim.references)))

      const values = Object.values(claim.claimsValues || {}) || []
      values.forEach((v) => {
        result[claimKey].push(createClaim(v, formatQualifiers(v.qualifiers), formatReferences(v.references)))
      })
    }
  })
  return result
}

function cleanClaims (claimsToClean) {
  const cleanedClaims = {}

  for (const [propertyId, claimArray] of Object.entries(claimsToClean)) {
    const cleanedClaimArray = []

    for (const claim of claimArray) {
      const value = claim?.value
      if (isEmptyValue(value)) {
        continue
      }

      const cleanedQualifiers = {}
      for (const [qualKey, qualVals] of Object.entries(claim.qualifiers || {})) {
        if (!qualKey || qualKey === 'null') {
          continue
        }
        const values = (Array.isArray(qualVals) ? qualVals : [qualVals])
          .filter(v => !isEmptyValue(v))
        if (values.length) {
          cleanedQualifiers[qualKey] = values
        }
      }

      const cleanedReferences = (claim.references || []).filter((refObj) => {
        const [k, v] = Object.entries(refObj)[0] || []
        return k && k !== 'null' && !isEmptyValue(v)
      })

      cleanedClaimArray.push({
        value,
        qualifiers: cleanedQualifiers,
        references: cleanedReferences
      })
    }

    if (cleanedClaimArray.length) {
      cleanedClaims[propertyId] = cleanedClaimArray
    }
  }

  return cleanedClaims
}

// Awaiting labelGenerationPromise once isn't enough: create() itself yields on
// getEntityFromPBID() below, and a claim edited during that window makes
// updateClaims() reassign labelGenerationPromise to a new in-flight generation.
// Loop until the observed promise reference is still the current one.
async function waitForCurrentLabelGeneration () {
  while (true) {
    const generation = labelGenerationPromise
    await generation
    if (generation === labelGenerationPromise) return
  }
}

async function create () {
  // Wait for any auto-generated-label lookup still in flight (e.g. the bibid
  // surname cascade), so we never submit a stale label read before it resolves.
  await waitForCurrentLabelGeneration()
  const existingPBID = await $wikibase.getEntityFromPBID(aliasValue.value)
  await waitForCurrentLabelGeneration()
  if (existingPBID === null) {
    try {
      const cleanedClaims = cleanClaims(claims.value)
      applyExtraClaimsOnSave(itemForm.getItemForm(props.table), cleanedClaims)

      const labels = { [entityLocale.value]: label.value }
      const descriptions = { [entityLocale.value]: description.value || ' ' }

      // Wikibase's default working language is English: without an "en" label
      // (and, for cnum, description), BETA/BITECA/BITAGAP items are hard to
      // find/read outside their own bibliography locale (#562).
      if (entityLocale.value !== 'en') {
        labels.en = label.value
        const descriptionConfig = getDefaultDescription(itemForm.getItemForm(props.table))
        if (descriptionConfig?.duplicateInEnglish) {
          descriptions.en = t(descriptionConfig.key, {}, { locale: 'en' })
        }
      }

      const aliases = { [entityLocale.value]: [aliasValue.value] }

      // Manuscripts/editions are hard to find because the label leads with
      // city/library, not the shelfmark: manid/copid's P10 alias hook adds it
      // as an alias -- duplicated under "en" the same way labels are (#562)
      // -- making them searchable by shelfmark too (#571). Resolves to []
      // when P10 is absent, matching the existing items backfilled via
      // QuickStatements.
      const extraAliases = await itemForm.getAliases(props.table, initialClaims.value, entityLocale.value)
      for (const value of extraAliases) {
        aliases[entityLocale.value].push(value)
        if (entityLocale.value !== 'en') {
          (aliases.en ??= []).push(value)
        }
      }

      const data = {
        labels,
        descriptions,
        aliases,
        claims: {
          ...cleanedClaims
        }
      }

      const response = await $wikibase.getWbEdit().entity.create(data, authStore.requestConfig)

      if (!response.success) {
        throw response
      }

      draft.clear()
      await router.push(localePath({
        path: '/item/' + response.entity.id,
        query: { justCreated: 'true' }
      }))
    } catch (error) {
      if (!isSessionExpired(error)) {
        draft.clear()
      }
      notifyError(error)
    }
  } else {
    $notification.error(t('messages.error.creation.pbid_already_exists', {
      pbid: aliasValue.value,
      item: `&nbsp;<a target="_blank" style="color: #ffffff; font-weight: bold;" href="${$wikibase.getQItemUrl(existingPBID)}">${existingPBID}</a>`
    }))
  }
}

let labelGenerationToken = 0
let labelGenerationPromise = Promise.resolve()

// Label generation lives in service/item-forms/ now (#527) -- every table is
// registered there. The token/promise pair guards against an in-flight
// lookup (e.g. bibid's async surname cascade) resolving after a newer one
// already updated the label.
async function generateLabelFromClaims () {
  const token = ++labelGenerationToken
  const generatedLabel = (await itemForm.generateLabel(props.table, initialClaims.value, entityLocale.value)) || ''
  if (token !== labelGenerationToken) return
  if (generatedLabel) {
    label.value = generatedLabel
  }
}
</script>

<style scoped>
.create {
  container: record / inline-size;
}

.create__main {
  display: grid;
  gap: 14px;
  max-width: 860px;
  padding-block: 8px 24px;
}

.title-field :deep(.v-field__input) {
  font-family: var(--v-font-heading);
  font-size: 1.375rem;
}

.create__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  justify-content: flex-end;
  margin-top: 24px;
  padding-block: 12px;
  background: #fff;
  border-top: 1px solid var(--pb-line-strong);
}

/* On a phone the reason takes several lines: too much of the screen to keep in view. */
@media (min-width: 600px) {
  .create__actions {
    position: sticky;
    z-index: 2;
    bottom: 0;
  }
}

.create__status {
  flex: 1 1 260px;
  color: var(--pb-ink-soft);
}
</style>
