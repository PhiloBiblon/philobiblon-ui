<template>
  <div v-if="claim">
    <div v-if="isSortable && claim.values.length > 1" class="sort">
      <v-select
        v-model="sortField"
        class="sort__field"
        :items="sortFieldItems"
        item-title="text"
        item-value="value"
        density="compact"
        hide-details
        :aria-label="t('search.results.sort_by')"
      />
      <item-util-action-button :icon="sortIcon" :label="sortDirectionLabel" @click="sortDescending = !sortDescending" />
    </div>

    <table v-if="isTable" class="values-table">
      <thead>
        <tr>
          <th scope="col"><span class="d-sr-only">{{ t('common.value') }}</span></th>
          <th v-for="id in qualifierIds" :key="id" scope="col">{{ qualifierLabels[id]?.value }}</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="value in visibleItems" :key="value.id">
          <tr>
            <td><item-value-base :claim="value" :value="value.mainsnak" type="claim" /></td>
            <td v-for="id in qualifierIds" :key="id">
              <item-qualifier-list v-if="value.qualifiers?.[id]" :claim="value" :qualifiers="value.qualifiers[id]" />
            </td>
          </tr>
          <tr v-if="value.references?.length" class="values-table__references">
            <td :colspan="qualifierIds.length + 1"><item-reference-base :claim="value" :table="table" /></td>
          </tr>
        </template>
      </tbody>
    </table>

    <ul v-else :class="['values', { 'values--plain': isPlain }]">
      <li v-for="value in visibleItems" :key="value.id" class="value">
        <item-value-base :claim="value" :value="value.mainsnak" :label="label" type="claim" @delete-claim="emit('delete-claim', $event)" />
        <dl v-if="getQualifierIds(value).length" :class="['qualifiers', { 'qualifiers--editing': isEditing }]">
          <div v-for="id in getQualifierIds(value)" :key="id" class="qualifier">
            <dt>{{ qualifierLabels[id]?.value }}</dt>
            <dd>
              <item-qualifier-list
                :key="value.qualifiers[id].length"
                :claim="value"
                :qualifiers="value.qualifiers[id]"
                :label="qualifierLabels[id]?.value"
                @delete-qualifier="deleteQualifier($event, value)"
              />
            </dd>
          </div>
        </dl>
        <div v-if="isEditing || value.references?.length" class="value-tools">
          <item-qualifier-create v-if="isEditing" :table="table" :claim="value" @create-qualifier="createQualifier($event, value)" />
          <item-reference-base :claim="value" :table="table" />
        </div>
      </li>
    </ul>

    <div v-if="hiddenCount > 0" class="more">
      <v-btn v-if="hiddenCount > PAGE_SIZE" variant="outlined" size="small" @click="limit += PAGE_SIZE">
        {{ t('item.show_more', { count: PAGE_SIZE }) }}
      </v-btn>
      <v-btn variant="outlined" size="small" @click="limit = Infinity">
        {{ t('item.show_all', { count: sortedItems.length }) }}
      </v-btn>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDisplay } from 'vuetify'
import { isTabular } from '~/service/statement-layout'

const props = defineProps({
  table: { type: String, required: true },
  claim: { type: Object, default: () => ({ values: [] }) },
  // Name of the property, for the fields that edit its values
  label: { type: String, default: null }
})

const emit = defineEmits(['delete-claim'])

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { width } = useDisplay()

const PAGE_SIZE = 20
// Narrower windows have no room for the columns of a table.
const TABLE_MIN_WIDTH = 960

const limit = ref(PAGE_SIZE)
const qualifierLabels = reactive({})
const p12Dates = ref({})
const p12Labels = ref({})
const sortField = ref('date')
const sortDescending = ref(true)

const sortFieldItems = computed(() => [
  { text: t('search.results.sort_option.date'), value: 'date' },
  { text: t('search.results.sort_option.name'), value: 'name' }
])

const sortIcons = {
  date: ['mdi-sort-calendar-ascending', 'mdi-sort-calendar-descending'],
  name: ['mdi-sort-alphabetical-ascending', 'mdi-sort-alphabetical-descending']
}

const sortIcon = computed(() => sortIcons[sortField.value][sortDescending.value ? 1 : 0])

const sortDirectionLabel = computed(() => sortDescending.value ? t('common.sort_descending') : t('common.sort_ascending'))

const isEditing = useItemEditing()

const isSortable = computed(() => props.claim?.property === 'P12')

const sortedItems = computed(() => {
  const values = props.claim?.values ?? []
  if (!isSortable.value) return values
  const direction = sortDescending.value ? -1 : 1
  const sortValues = sortField.value === 'name' ? p12Labels.value : p12Dates.value
  return [...values].sort((a, b) => {
    const qA = a.mainsnak?.datavalue?.value?.id
    const qB = b.mainsnak?.datavalue?.value?.id
    const valueA = sortValues[qA]
    const valueB = sortValues[qB]
    if (!valueA && !valueB) return 0
    if (!valueA) return 1
    if (!valueB) return -1
    return direction * valueA.localeCompare(valueB)
  })
})

const visibleItems = computed(() => sortedItems.value.slice(0, limit.value))
const hiddenCount = computed(() => sortedItems.value.length - visibleItems.value.length)

// Every qualifier used by some value, in the order of the wiki configuration.
const qualifierIds = computed(() => {
  const ids = [...new Set((props.claim?.values ?? []).flatMap(value => Object.keys(value.qualifiers ?? {})))]
  const order = props.claim?.qualifiersOrder
  return order ? ids.sort((a, b) => order.indexOf(a) - order.indexOf(b)) : ids
})

const isTable = computed(() => !isEditing.value && width.value >= TABLE_MIN_WIDTH &&
  isTabular(props.claim?.values ?? [], qualifierIds.value))

// Nothing but the values: they need no rule between them.
const isPlain = computed(() => !isEditing.value && qualifierIds.value.length === 0 &&
  !props.claim?.values?.some(value => value.references?.length))

watch(qualifierIds, loadQualifierLabels, { immediate: true })

watch([locale, () => props.claim?.values?.length], () => {
  if (isSortable.value) {
    loadP12SortData()
  }
}, { immediate: true })

// A value just added goes last: keep it in view.
watch(() => props.claim?.values?.length, (count, previousCount) => {
  if (count > previousCount) {
    limit.value = Infinity
  }
})

async function loadQualifierLabels (ids) {
  await Promise.all(ids.filter(id => !(id in qualifierLabels)).map(async (id) => {
    qualifierLabels[id] = await $wikibase.getEntityLabel(props.table, id, locale.value)
  }))
}

function getQualifierIds (value) {
  return qualifierIds.value.filter(id => value.qualifiers?.[id])
}

async function loadP12SortData () {
  const qIds = (props.claim?.values ?? [])
    .map(v => v.mainsnak?.datavalue?.value?.id)
    .filter(Boolean)
  if (!qIds.length) return
  const query = $wikibase.$query.addPrefixes(
    `SELECT ?item ?date ?label WHERE {
      VALUES ?item { ${qIds.map(id => `wd:${id}`).join(' ')} }
      OPTIONAL { ?item wdt:P49 ?date }
      ${$wikibase.$query.generateLangFilters(locale.value)}
    }`
  )
  const results = await $wikibase.runSparqlQuery(query, true).catch((error) => {
    // Sorting is cosmetic: on failure the values are shown unsorted.
    console.warn('P49 sort data could not be loaded', error)
    return []
  })
  const dates = {}
  const labels = {}
  for (const row of results) {
    if (row?.item && row?.label) {
      labels[row.item] = row.label
    }
    if (row?.item && row?.date) {
      dates[row.item] = row.date
    }
  }
  p12Dates.value = dates
  p12Labels.value = labels
}

function createQualifier (qualifiers, value) {
  if (!value.qualifiers) {
    value.qualifiers = {}
  }
  value.qualifiers[qualifiers[0].property] = qualifiers
}

function deleteQualifier (qualifier, value) {
  const qualifiers = value.qualifiers[qualifier.property]
  const findIndex = qualifiers.findIndex(item => item.hash === qualifier.hash)
  if (findIndex !== -1) {
    qualifiers.splice(findIndex, 1)
  }
  if (!qualifiers.length) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete value.qualifiers[qualifier.property]
  }
}
</script>

<style scoped>
.sort {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 6px;
}

.sort__field {
  flex: 0 0 140px;
}

.values {
  padding: 0;
  list-style: none;
}

.value + .value {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dotted var(--pb-line-strong);
}

.values--plain .value + .value {
  margin-top: 4px;
  padding-top: 0;
  border-top: 0;
}

.qualifiers {
  margin-top: 2px;
}

.qualifier {
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
}

.qualifier dt {
  color: var(--pb-ink-soft);
}

.qualifier dd {
  flex: 0 1 auto;
  min-width: 0;
}

.qualifiers--editing .qualifier {
  display: grid;
  grid-template-columns: minmax(110px, 170px) minmax(0, 1fr);
  gap: 0 16px;
  padding-block: 4px;
}

.qualifiers--editing dt {
  padding-top: 5px;
  line-height: 1.35;
}

.values-table {
  width: 100%;
  border-collapse: collapse;
}

.values-table th,
.values-table td {
  padding: 5px 16px 5px 0;
  text-align: start;
  vertical-align: top;
  overflow-wrap: break-word;
}

.values-table th {
  padding-top: 0;
  font-weight: 400;
  color: var(--pb-ink-soft);
}

.values-table tbody tr:not(.values-table__references) td {
  border-top: 1px dotted var(--pb-line-strong);
}

.values-table__references td {
  padding-top: 0;
}

.more {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}
</style>
