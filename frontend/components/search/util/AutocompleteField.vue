<template>
  <v-autocomplete
    ref="autocompleteRef"
    v-model="internalValue"
    v-model:search="search"
    variant="outlined"
    density="compact"
    hide-details
    clearable
    persistent-clear
    menu-icon=""
    :label="label"
    v-bind="$attrs"
    :loading="loadingItems"
    :disabled="isDisabled"
    :no-data-text="checkNoDataText"
    :items="items"
    no-filter
    item-title="text"
    item-value="value"
    hide-select
    :menu-props="menuProps"
    @focus="measureWidth"
  >
    <template #item="{ props: itemProps, item }">
      <v-list-item v-bind="itemProps" density="compact" :lines="item.value?.desc ? 'two' : 'one'">
        <template #title>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span v-html="$sanitize(item.text)" />
        </template>
        <template #subtitle>
          {{ truncateDesc(item.value?.desc) }}
        </template>
      </v-list-item>
    </template>
    <template #append-inner>
      <search-util-help-tooltip :text="hint" :label="label" />
    </template>
  </v-autocomplete>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  value: { type: [String, Object], default: null },
  name: { type: String, default: '' },
  table: { type: String, required: true },
  database: { type: String, required: true },
  bitagapGroup: { type: String, required: true },
  autocomplete: { type: Object, default: null },
  label: { type: String, default: '' },
  hint: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['reset-value'])

const { $sanitize, $wikibase } = useNuxtApp()
const { notifyError } = useNotifyError()
const { t, locale } = useI18n()
const { noDataText } = useNoDataText()

// While the backend is materializing the query's results (indexLoading), re-fetch
// automatically every RETRY_DELAY_MILLIS, up to RETRY_MAX_ATTEMPTS per typed input.
const RETRY_DELAY_MILLIS = 4000
const RETRY_MAX_ATTEMPTS = 15

const autocompleteRef = ref(null)
const internalValue = ref(null)
const items = ref([])
const loadingItems = ref(false)
const indexLoading = ref(false)
const search = ref(null)
const allowFreeText = ref(false)
let searchTimeout = null
let retryTimeout = null
let retryCount = 0
const inputWidth = ref(0)

const menuProps = computed(() => ({
  ...(inputWidth.value ? { maxWidth: inputWidth.value, minWidth: inputWidth.value } : {})
}))

// Measured on focus, not on mount: the field may be mounted hidden, and the window resized.
function measureWidth () {
  inputWidth.value = autocompleteRef.value?.$el?.getBoundingClientRect().width || 0
}

const checkNoDataText = computed(() => {
  if (indexLoading.value) {
    return t('search.form.common.index_loading')
  }
  return noDataText({ search: search.value, loading: loadingItems.value })
})
const isDisabled = computed(() => props.disabled)

if (props.value instanceof Object && Object.keys(props.value).length !== 0) {
  internalValue.value = props.value
  items.value = [{ text: props.value.label, value: props.value }]
}
allowFreeText.value = props.autocomplete?.allowFreeText

watch(() => props.value, (val) => {
  if (allowFreeText.value) {
    const regex = new RegExp(`${t('search.form.common.find_text')} "(.*?)"`)
    const match = val?.label?.match(regex)
    if (match && match[1]) {
      val.label = match[1]
      if (items.value[0]) {
        items.value[0].text = val.label
      }
    }
  }
  internalValue.value = val
  search.value = val ? val?.label : ''
})

watch(internalValue, (val) => {
  emit('reset-value', val)
})

watch(search, (val) => {
  clearTimeout(retryTimeout)
  retryCount = 0
  if (!val) {
    // Drop a search still waiting for its debounce: it would fill the now empty field.
    clearTimeout(searchTimeout)
    loadingItems.value = false
    indexLoading.value = false
    const selected = internalValue.value
    items.value = selected ? [{ text: selected.label, value: selected }] : []
    return
  }
  if (props.value && val === props.value.label) {
    return
  }
  loadingItems.value = true
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    fetchItems(val)
  }, 500)
})

watch(() => props.database, () => {
  items.value = []
})

function fetchItems (query) {
  const sparqlQuery = $wikibase.$query.filterQuery(props.autocomplete.query, props.table)
  if (process.env.debug) {
    console.log(`run sparlql query:\n${sparqlQuery}`)
  }
  const hint = props.name ? `${props.table}.${props.name}` : props.table
  // aliases (altLabels) are searchable but never displayed as the option label.
  $wikibase.cachedSearch(sparqlQuery, query,
    { searchVars: 'label,aliases', hint, lang: locale.value, group: props.database, bitagapGroup: props.bitagapGroup })
    .then((data) => {
      // The field was cleared while the request was running.
      if (!search.value) { return }
      if (data.indexLoading) {
        indexLoading.value = true
        items.value = []
        loadingItems.value = false
        scheduleRetry(query)
        return
      }
      indexLoading.value = false
      retryCount = 0
      const results = data.results
      if (allowFreeText.value) {
        const findTextLabel = `${t('search.form.common.find_text')} "${query}"`
        results.unshift({ text: findTextLabel, value: { label: findTextLabel, textString: query } })
      }
      items.value = results
      loadingItems.value = false
    })
    .catch((error) => {
      indexLoading.value = false
      notifyError(error)
      loadingItems.value = false
    })
}

function scheduleRetry (query) {
  clearTimeout(retryTimeout)
  if (retryCount >= RETRY_MAX_ATTEMPTS) {
    return
  }
  retryCount++
  retryTimeout = setTimeout(() => {
    // Only re-fetch if the user hasn't typed something else meanwhile.
    if (search.value === query) {
      fetchItems(query)
    }
  }, RETRY_DELAY_MILLIS)
}

onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
  clearTimeout(retryTimeout)
})

function truncateDesc (desc) {
  if (!desc || desc.length <= 100) return desc
  return desc.substring(0, 100) + '...'
}
</script>
