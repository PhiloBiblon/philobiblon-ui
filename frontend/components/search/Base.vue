<template>
  <div class="wrap">
    <page-heading
      :title="t(`menu.item.search.item.${table}.label`)"
      :subtitle="t(`menu.item.search.item.${table}.desc`)"
    >
      <v-btn variant="text" prepend-icon="mdi-help-circle-outline" :to="localePath('/wiki/Help')">
        {{ t('menu.item.help.label') }}
      </v-btn>
      <v-btn
        v-if="authStore.isLogged"
        variant="outlined"
        prepend-icon="mdi-plus"
        :to="localePath(`/item/${table}/create`)"
      >
        {{ t('search.button.create_item') }}
      </v-btn>
    </page-heading>
    <search-filters
      ref="qs"
      :table="table"
      :form="form"
      @on-search="countAndSearch"
      @back-search="clearResults"
      @clear-search="clearResults"
    />
    <search-results
      v-if="showResults && !waitingResults"
      :table="table"
      :sparql-query="sparqlQuery"
      :results="results"
      :total-results="totalResults"
      :results-per-page="RESULTS_PER_PAGE"
      :subject="searchedSubject"
      :database="activeDatabase"
      @on-sort-by-id="search"
      @on-sort-descending="search"
      @on-pagination="changePage"
    />
    <div v-if="waitingResults" class="results-loading">
      <p role="status">{{ t('search.results.searching') }}</p>
      <v-skeleton-loader v-for="n in 8" :key="n" type="list-item-two-line" />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'
import { RESULTS_PER_PAGE, useQueryStatusStore } from '~/stores/queryStatus'

const props = defineProps({
  table: { type: String, default: null },
  formDefinition: { type: Object, default: null }
})

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const localePath = useLocalePath()
const authStore = useAuthStore()
const queryStatusStore = useQueryStatusStore()

const form = ref(null)
const showResults = ref(false)
const waitingCount = ref(false)
const waitingItems = ref(false)
const sparqlQuery = ref(null)
const results = ref([])
const totalResults = ref(0)
const searchedSubject = ref(null)
const qs = ref(null)
let searchErrorShown = false
// FactGrid can take a minute to answer, and the search can be changed or dropped meanwhile: only
// the answers to the last run of each query count.
const lastRun = { count: 0, items: 0 }

const waitingResults = computed(() => waitingItems.value || waitingCount.value)
const activeDatabase = computed(() => form.value?.input?.group?.value || 'ALL')

useHead({ title: () => t(`menu.item.search.item.${props.table}.label`) })

if (queryStatusStore.currentTable !== props.table) {
  queryStatusStore.resetStatus(props.table)
}
const storedForm = queryStatusStore.form
if (storedForm) {
  form.value = storedForm
} else {
  form.value = props.formDefinition
}
if (queryStatusStore.showResults === true) {
  countAndSearch()
}

// See middleware/search-scroll.global.js. The results move on to the last item once shown.
onMounted(() => window.scrollTo(0, 0))

function countAndSearch () {
  searchErrorShown = false
  queryStatusStore.setForm(JSON.parse(JSON.stringify(form.value)))
  captureSearchedSubject()
  count()
  search()
}

// Capture the subject selected for the executed query so the results can link
// back to its subid item page (where the back pointers list every record with
// that heading).
function captureSearchedSubject () {
  const subjectValue = form.value?.input?.subject?.value
  const qid = subjectValue?.target_item
  searchedSubject.value = qid ? { label: subjectValue.label, qid } : null
}

function count () {
  const run = ++lastRun.count
  waitingCount.value = true
  $wikibase.runSparqlQuery($wikibase.$query.countQuery(props.table, form.value, locale.value), true)
    .then((res) => {
      if (run !== lastRun.count) return
      const raw = res[0]
      const parsed = typeof raw === 'object' ? parseInt(raw?.count ?? '', 10) : parseInt(raw ?? '', 10)
      totalResults.value = Number.isNaN(parsed) ? 0 : parsed
      queryStatusStore.setTotalResults(totalResults.value)
      waitingCount.value = false
    })
    .catch((err) => {
      if (run !== lastRun.count) return
      waitingCount.value = false
      if (!searchErrorShown) {
        searchErrorShown = true
        notifyError(err)
      } else {
        console.error(err)
      }
    })
}

function search () {
  const run = ++lastRun.items
  waitingItems.value = true
  sparqlQuery.value = $wikibase.$query.itemsQuery(props.table, form.value, locale.value, RESULTS_PER_PAGE)
  results.value = []
  $wikibase.runSparqlQuery(sparqlQuery.value)
    .then((res) => {
      if (run !== lastRun.items) return
      results.value = Object.values(res)
      queryStatusStore.setResultItems(results.value.map(result => result.item))
      waitingItems.value = false
      showResults.value = true
    })
    .catch((err) => {
      if (run !== lastRun.items) return
      waitingItems.value = false
      qs.value?.back()
      if (!searchErrorShown) {
        searchErrorShown = true
        notifyError(err)
      } else {
        console.error(err)
      }
    })
}

function changePage () {
  window.scrollTo({ top: 0 })
  search()
}

function clearResults () {
  lastRun.count++
  lastRun.items++
  showResults.value = false
  waitingCount.value = false
  waitingItems.value = false
  searchedSubject.value = null
  queryStatusStore.setShowResults(showResults.value)
  queryStatusStore.setPage(1)
  queryStatusStore.setSortBy('name')
  queryStatusStore.setSortDescending(false)
  queryStatusStore.setResultItems([])
  queryStatusStore.setLastItem(null)
}
</script>

<style scoped>
.results-loading {
  margin-top: 24px;
}

.results-loading p {
  margin-bottom: 8px;
  color: var(--pb-ink-soft);
}

.results-loading :deep(.v-skeleton-loader__bone) {
  margin-inline-start: 0;
}
</style>
