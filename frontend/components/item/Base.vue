<template>
  <div class="wrap">
    <item-util-load-error v-if="loadError && !showItem" class="my-8" @retry="getEntity(true)" />
    <item-skeleton v-else-if="!showItem" />
    <template v-else>
      <div class="item-trail">
        <NuxtLink :to="localePath(`/search/${table}/query`)" class="item-trail__back">
          <v-icon icon="mdi-arrow-left" size="20" aria-hidden="true" />
          {{ hasResults ? t('item.back_to_results') : t('item.back_to_search', { type: typeLabel }) }}
        </NuxtLink>
        <div v-if="resultPosition" class="item-trail__steps">
          <v-btn
            icon="mdi-chevron-left"
            variant="text"
            size="small"
            :disabled="!previousResult"
            :aria-label="t('item.previous_result')"
            :title="t('item.previous_result')"
            @click="goToResult(previousResult)"
          />
          <span>{{ t('item.result_position', { position: formatNumber(resultPosition), total: formatNumber(queryStatusStore.totalResults) }) }}</span>
          <v-btn
            icon="mdi-chevron-right"
            variant="text"
            size="small"
            :disabled="!nextResult"
            :aria-label="t('item.next_result')"
            :title="t('item.next_result')"
            @click="goToResult(nextResult)"
          />
        </div>
      </div>

      <header class="item-header">
        <div class="item-header__meta">
          <span class="item-header__type">
            <v-icon :icon="getRecordTypeIcon(table)" size="20" aria-hidden="true" />
            {{ typeLabel }}
          </span>
          <span>{{ pbid }}</span>
          <a
            :href="$wikibase.getQItemUrl(item.id)"
            target="_blank"
            rel="noopener"
            :title="t('item.view_in_factgrid')"
          >{{ item.id }}</a>
          <v-btn-toggle
            v-if="authStore.isLogged"
            class="item-header__mode"
            :model-value="mode"
            mandatory
            density="compact"
            variant="outlined"
            divided
            :aria-label="t('item.mode.label')"
            @update:model-value="setMode"
          >
            <v-btn value="read" prepend-icon="mdi-eye-outline">{{ t('item.mode.read') }}</v-btn>
            <v-btn value="edit" prepend-icon="mdi-pencil-outline">{{ t('item.mode.edit') }}</v-btn>
          </v-btn-toggle>
        </div>
        <template v-if="isEditing">
          <item-util-edit-text-field :label="t('item.title')" :save="editLabel" :value="label.value" :single-line="false" multiline class="title-field" />
          <item-util-edit-text-field :label="t('item.description')" :save="editDescription" :value="description.value" :single-line="false" multiline class="mt-2" />
        </template>
        <template v-else>
          <h1 class="item-header__title"><item-util-view-text-lang :value="label" /></h1>
          <p v-if="description.value" class="item-header__description">
            <item-util-view-text-lang :value="description" />
          </p>
        </template>
      </header>

      <div class="item-layout">
        <details v-if="!hasSideIndex && claimsLoaded" class="item-layout__index-top">
          <summary>{{ t('item.on_this_page') }}</summary>
          <item-page-index :sections="sections" />
        </details>
        <!-- The parts of an item choose fields or values when they are created -->
        <div :key="isEditing ? 'edit' : 'read'" class="item-record">
          <item-util-load-error v-if="loadError" @retry="getEntity(true)" />
          <item-skeleton v-else-if="!claimsLoaded" :header="false" />
          <item-claims v-else anchors :table="table" :item="item" :claims="claimsOrdered" :template-claims="templateClaims" />
          <!-- These load meanwhile, out of sight: the statements would push them down -->
          <div v-show="claimsLoaded">
            <section class="item-section">
              <h2 v-if="hasRelatedTable" id="related" class="section-heading" tabindex="-1">{{ t('item.related_items') }}</h2>
              <item-related-tables :item-id="item.id" :table="table" @loaded="setRelated" />
            </section>
            <section class="item-section">
              <h2 v-if="hasNotes || isEditing" id="notes" class="section-heading" tabindex="-1">{{ t('item.notes') }}</h2>
              <item-notes :item-id="item.id" @has-notes="hasNotes = $event" />
            </section>
            <section v-if="externalIdClaims.length || isEditing" class="item-section">
              <h2 id="identifiers" class="section-heading" tabindex="-1">{{ t('item.identifiers') }}</h2>
              <item-claims :table="table" :item="item" :claims="externalIdClaims" />
            </section>
          </div>
        </div>
        <item-page-index v-if="hasSideIndex && claimsLoaded" class="item-layout__index-side" :sections="sections" />
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDisplay } from 'vuetify'
import { useAuthStore } from '~/stores/auth'
import { useCurrentRecordStore } from '~/stores/currentRecord'
import { RESULTS_PER_PAGE, useQueryStatusStore } from '~/stores/queryStatus'
import { getBibliographyClaimValue } from '~/service/item-forms/engine.js'
import { getRecordTypeIcon } from '~/service/record-types'

const props = defineProps({
  id: { type: String, default: null },
  database: { type: String, required: true },
  table: { type: String, required: true },
  entity: { type: Object, default: null }
})

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const router = useRouter()
const localePath = useLocalePath()
const { width } = useDisplay()
const authStore = useAuthStore()
const currentRecordStore = useCurrentRecordStore()
const queryStatusStore = useQueryStatusStore()
const { mode, setMode, isEditing } = provideItemEditing()

// Below this width the index would squeeze the record: it goes above it, folded.
const SIDE_INDEX_MIN_WIDTH = 1180

const item = ref(null)
const label = ref(null)
const description = ref(null)
const showItem = ref(false)
const claimsLoaded = ref(false)
const loadError = ref(false)
const claimsOrdered = ref([])
const externalIdClaims = ref([])
const templateClaims = ref([])
const propertyLabels = reactive({})
const relatedGroups = ref([])
const hasRelatedTable = ref(false)
const hasNotes = ref(false)
let templateClaimsRequested = false
let lastTemplateRun = 0
let lastRequestId = 0

const typeLabel = computed(() => t(`menu.item.search.item.${props.table}.label`))
const pbid = computed(() => $wikibase.getPBID(item.value, props.database, props.table))
const hasSideIndex = computed(() => width.value >= SIDE_INDEX_MIN_WIDTH)

const sections = computed(() => [
  ...claimsOrdered.value.map(({ property, values }) => ({
    id: `statement-${property}`, label: propertyLabels[property], count: values.length
  })),
  ...(hasRelatedTable.value ? [{ id: 'related', label: t('item.related_items'), isGroup: true }] : []),
  ...relatedGroups.value.map(({ id, label, total }) => ({ id, label: t(label), count: total })),
  ...(hasNotes.value || isEditing.value ? [{ id: 'notes', label: t('item.notes'), isGroup: true }] : []),
  ...(externalIdClaims.value.length || isEditing.value
    ? [{ id: 'identifiers', label: t('item.identifiers'), isGroup: true }]
    : [])
])

// Position of the item in the results page it was opened from, to step through them.
const hasResults = computed(() => queryStatusStore.showResults && queryStatusStore.currentTable === props.table)
const resultIndex = computed(() => hasResults.value ? queryStatusStore.resultItems.indexOf(props.id) : -1)
const resultPosition = computed(() => resultIndex.value === -1
  ? null
  : (queryStatusStore.currentPage - 1) * RESULTS_PER_PAGE + resultIndex.value + 1)
const previousResult = computed(() => queryStatusStore.resultItems[resultIndex.value - 1])
const nextResult = computed(() => queryStatusStore.resultItems[resultIndex.value + 1])

useHead({ title: () => item.value ? pbid.value : null })

// Names for the index, also of the statements added while editing.
watch(() => claimsOrdered.value.map(({ property }) => property), (properties) => {
  properties.filter(property => !(property in propertyLabels)).forEach(async (property) => {
    const propertyLabel = await $wikibase.getEntityLabel(props.table, property, locale.value)
    propertyLabels[property] = propertyLabel?.value ?? property
  })
})

watch(isEditing, async (editing) => {
  if (!item.value) return
  if (editing) {
    await appendTemplateClaims(item.value.claims).catch(notifyError)
  } else {
    // The fields keep what they save to themselves: read the item again to show it.
    await getEntity(true)
  }
})

onMounted(async () => {
  if (props.id) {
    await getEntity()
  }
})

function goToResult (id) {
  queryStatusStore.setLastItem(id)
  // The bibliography of the search (maybe ALL), not the one resolved for this item
  const database = queryStatusStore.form?.input?.group?.value || 'ALL'
  router.push(localePath({ path: `/item/${id}`, query: { database, table: props.table } }))
}

function formatNumber (number) {
  return number.toLocaleString(locale.value)
}

function setRelated ({ groups, failed }) {
  relatedGroups.value = groups
  hasRelatedTable.value = groups.length > 0 || failed
}

async function getEntity (refresh = false) {
  const requestId = ++lastRequestId
  showItem.value = false
  claimsLoaded.value = false
  loadError.value = false
  try {
    const entity = refresh
      ? await $wikibase.getEntity(props.id, locale.value, true)
      : props.entity ?? await $wikibase.getEntity(props.id, locale.value)
    if (requestId !== lastRequestId) return
    if (refresh) {
      // The fresh claims may now hold what a template row was for: compute the rows again
      templateClaims.value = []
      templateClaimsRequested = false
      lastTemplateRun++
    }
    item.value = entity
    label.value = await $wikibase.getValueByLang(entity.labels, locale.value)
    description.value = await $wikibase.getValueByLang(entity.descriptions, locale.value)
    currentRecordStore.set({ database: props.database, table: props.table })
    claimsOrdered.value = []
    externalIdClaims.value = []
    showItem.value = true
    // Load every property the page needs in batches, so the per-claim lookups hit the cache
    await $wikibase.prefetchProperties(collectPropertyIds(entity.claims))
    if (requestId !== lastRequestId) return
    await handleClaims(entity, requestId)
  } catch (err) {
    if (requestId !== lastRequestId) return
    if (claimsLoaded.value) {
      notifyError(err)
    } else {
      console.error(err)
      loadError.value = true
    }
  }
}

// Claim keys, qualifier keys and reference snak keys of every statement
function collectPropertyIds (claims) {
  const ids = new Set()
  for (const [property, statements] of Object.entries(claims ?? {})) {
    ids.add(property)
    for (const statement of statements) {
      Object.keys(statement.qualifiers ?? {}).forEach(id => ids.add(id))
      for (const reference of statement.references ?? []) {
        Object.keys(reference.snaks ?? {}).forEach(id => ids.add(id))
      }
    }
  }
  return [...ids]
}

async function handleClaims (entity, requestId) {
  const allClaims = await $wikibase.getOrderedClaims(props.table, entity.claims)
  for (const claim of allClaims) {
    const entityProperty = await $wikibase.getEntity(claim.property, locale.value)
    if (requestId !== lastRequestId) return
    if (entityProperty.datatype === 'external-id') {
      externalIdClaims.value.push(claim)
    } else {
      claimsOrdered.value.push(claim)
    }
  }

  claimsLoaded.value = true

  if (isEditing.value) {
    await appendTemplateClaims(entity.claims)
  }
}

async function appendTemplateClaims (existingClaims) {
  if (templateClaimsRequested) return
  templateClaimsRequested = true
  // Rows computed from claims that have been read again since then are dropped
  const run = lastTemplateRun
  try {
    const template = await $wikibase.getClaimsOrderForNewItem(props.table)
    if (!template) return

    const existingPropertyIds = new Set(Object.keys(existingClaims))
    const missingPropIds = Object.keys(template).filter(id => !existingPropertyIds.has(id))
    if (!missingPropIds.length) return

    const entities = await $wikibase.getEntities(missingPropIds, locale.value)

    for (const propId of missingPropIds) {
      const entityProperty = entities[propId]
      if (!entityProperty?.datatype || entityProperty.datatype === 'external-id') continue

      const altLabel = await $wikibase.getEntityLabel(props.table, propId, locale.value)
      if (run !== lastTemplateRun) return
      const defaultValue = propId === 'P131' ? getBibliographyClaimValue(props.database) : null

      templateClaims.value.push({
        default: true,
        property: {
          label: altLabel?.value ?? propId,
          id: propId,
          datatype: entityProperty.datatype
        },
        mainsnak: { property: propId },
        claimsValues: [],
        value: {
          property: propId,
          datatype: entityProperty.datatype,
          datavalue: { value: defaultValue }
        },
        qualifiers: [],
        references: []
      })
    }
  } catch (err) {
    if (run !== lastTemplateRun) return
    templateClaimsRequested = false
    throw err
  }
}

async function editLabel (labelValue) {
  const response = await $wikibase.getWbEdit().label.set(
    { id: item.value.id, language: locale.value, value: labelValue },
    authStore.requestConfig
  )
  refreshIfReading()
  return response
}

async function editDescription (descriptionValue) {
  const response = await $wikibase.getWbEdit().description.set(
    { id: item.value.id, language: locale.value, value: descriptionValue },
    authStore.requestConfig
  )
  refreshIfReading()
  return response
}

// A save that ends after switching to the reading view: the item read then may not have it yet.
function refreshIfReading () {
  if (!isEditing.value) {
    getEntity(true)
  }
}
</script>

<style scoped>
.item-trail {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 24px;
  min-height: 40px;
  padding-top: 16px;
}

.item-trail__back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
}

.item-trail__back:hover {
  text-decoration: underline;
}

.item-trail__steps {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--pb-ink-soft);
}

.item-header {
  padding-block: 14px 24px;
}

.item-header__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 20px;
}

.item-header__type {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.item-header__mode {
  margin-inline-start: auto;
  color: var(--pb-ink-soft);
}

.item-header__mode .v-btn--active {
  color: var(--pb-rubric);
}

.item-header__title {
  max-width: 32em;
  margin-top: 8px;
  font-family: var(--v-font-heading);
  font-size: clamp(1.625rem, 1.35rem + 1.1vw, 2.125rem);
  font-weight: 500;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.item-header__description {
  max-width: 75ch;
  margin-top: 6px;
  color: var(--pb-ink-soft);
}

.title-field {
  margin-top: 14px;
}

.title-field :deep(.v-field__input) {
  font-family: var(--v-font-heading);
  font-size: clamp(1.25rem, 1rem + 1.5vw, 1.625rem);
  line-height: 1.25;
}

.item-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 24px 48px;
}

.item-record {
  min-width: 0;
  container: record / inline-size;
}

.item-section {
  margin-top: 40px;
}

.item-section:not(:has(> h2)) {
  margin-top: 0;
}

.item-section > h2 {
  margin-bottom: 14px;
  outline: none;
}

.item-layout__index-top {
  padding: 10px 16px;
  background: var(--pb-panel);
  border-radius: 6px;
}

.item-layout__index-top summary {
  font-weight: 600;
  cursor: pointer;
}

.item-layout__index-top :deep(.item-index__title) {
  display: none;
}

.item-layout__index-top :deep(.item-index) {
  margin-top: 10px;
}

.item-layout__index-side {
  position: sticky;
  top: 88px;
  align-self: start;
  max-height: calc(100vh - 112px);
  padding-block: 14px;
  overflow-y: auto;
}

@media (min-width: 1180px) {
  .item-layout {
    grid-template-columns: minmax(0, 1fr) 220px;
  }
}
</style>
