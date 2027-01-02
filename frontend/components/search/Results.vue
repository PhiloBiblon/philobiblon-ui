<template>
  <section class="results">
    <p v-if="subject?.qid" class="results__subject">
      {{ t('search.results.subject') }}
      <NuxtLink :to="subjectLink">{{ subject.label }}</NuxtLink>
    </p>

    <div v-if="totalResults === 0" class="results__empty">
      <h2 class="section-heading">{{ t('search.results.not_found') }}</h2>
      <p>{{ t('search.results.not_found_hint') }}</p>
    </div>

    <template v-else>
      <div class="results__bar">
        <h2 class="results__count" aria-live="polite">
          {{ t('search.results.range', { from: n(firstPosition), to: n(lastPosition), total: n(totalResults) }) }}
        </h2>
        <div class="results__tools">
          <v-select
            :model-value="queryStatusStore.sortBy"
            class="results__sort"
            variant="outlined"
            density="compact"
            hide-details
            :items="sortItems"
            item-title="text"
            item-value="value"
            :label="t('search.results.sort_by').replace(/:$/, '')"
            @update:model-value="changeSortBy"
          />
          <v-btn
            :icon="sortIcon"
            variant="text"
            :aria-label="sortDirectionLabel"
            :title="sortDirectionLabel"
            @click="changeSortDescending"
          />
          <a :href="config.sparqlBaseUrl + '/#' + encodeURI(sparqlQuery)" target="_blank" rel="noopener">SPARQL</a>
        </div>
      </div>

      <ol class="results__list" :start="firstPosition">
        <li v-for="result in results" :key="result.item" :class="{ 'results__item--last': result.item === lastItem }">
          <NuxtLink :ref="el => setItemRef(result.item, el)" :to="getItemLink(result.item)" class="result" @click="queryStatusStore.setLastItem(result.item)">
            <span class="result__title">{{ result.label }}</span>
            <span class="result__meta">
              <span class="result__id">{{ result.pbids }}</span>
              <template v-if="result.desc"> · {{ result.desc }}</template>
            </span>
          </NuxtLink>
        </li>
      </ol>

      <v-pagination
        v-if="totalResults > resultsPerPage"
        :model-value="queryStatusStore.currentPage"
        class="results__pagination"
        :length="Math.ceil(totalResults / resultsPerPage)"
        :total-visible="smAndDown ? 3 : 7"
        @update:model-value="changePage"
      />
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useDisplay } from 'vuetify'
import { useQueryStatusStore } from '~/stores/queryStatus'

const props = defineProps({
  table: { type: String, default: null },
  sparqlQuery: { type: String, default: null },
  results: { type: Array, default: null },
  totalResults: { type: Number, default: 0 },
  resultsPerPage: { type: Number, default: 0 },
  subject: { type: Object, default: null },
  database: { type: String, default: 'ALL' }
})

const emit = defineEmits(['on-sort-by-id', 'on-sort-descending', 'on-pagination'])

const { t, locale } = useI18n()
const { smAndDown } = useDisplay()
const { $wikibase } = useNuxtApp()
const config = useRuntimeConfig().public
const localePath = useLocalePath()
const queryStatusStore = useQueryStatusStore()

// Link to the subject item's own page, where the back pointers (#175) list
// every record that uses this heading. The subject qid isn't always a subid
// entry (P243 is also used as a subject reference on other tables), so the
// table isn't specified — the item page resolves it from the entity itself.
const subjectLink = computed(() => props.subject?.qid
  ? localePath({
    path: '/item/' + props.subject.qid,
    query: { database: props.database }
  })
  : null)

const firstPosition = computed(() => (queryStatusStore.currentPage - 1) * props.resultsPerPage + 1)
const lastPosition = computed(() => firstPosition.value + props.results.length - 1)

const sortItems = computed(() => {
  const items = [
    { text: t('search.results.sort_option.id'), value: 'id' },
    { text: t('search.results.sort_option.name'), value: 'name' }
  ]
  if ($wikibase.$query.supportsDateSort(props.table)) {
    items.push({ text: t('search.results.sort_option.date'), value: 'date' })
  }
  return items
})

const SORT_ICONS = { id: 'mdi-sort-numeric', name: 'mdi-sort-alphabetical', date: 'mdi-sort-calendar' }

const sortIcon = computed(() =>
  `${SORT_ICONS[queryStatusStore.sortBy]}-${queryStatusStore.isSortDescending ? 'descending' : 'ascending'}`)
const sortDirectionLabel = computed(() =>
  queryStatusStore.isSortDescending ? t('common.sort_descending') : t('common.sort_ascending'))

// Coming back from an item, the list resumes at that item instead of at the top.
const lastItem = queryStatusStore.lastItem
const itemRefs = {}

onMounted(() => {
  itemRefs[lastItem]?.scrollIntoView({ block: 'center' })
})

function setItemRef (id, component) {
  itemRefs[id] = component?.$el
}

function n (number) {
  return number.toLocaleString(locale.value)
}

function getItemLink (id) {
  return localePath({
    path: '/item/' + id,
    query: { database: props.database, table: props.table }
  })
}

function changePage (page) {
  queryStatusStore.setPage(page)
  queryStatusStore.setLastItem(null)
  emit('on-pagination', page)
}

function changeSortBy (sortBy) {
  queryStatusStore.setSortBy(sortBy)
  queryStatusStore.setPage(1)
  emit('on-sort-by-id', sortBy === 'id')
}

function changeSortDescending () {
  queryStatusStore.setSortDescending(!queryStatusStore.isSortDescending)
  emit('on-sort-descending', queryStatusStore.isSortDescending)
}
</script>

<style scoped>
.results {
  margin-top: 24px;
}

.results__subject {
  margin-bottom: 16px;
}

.results__empty {
  padding-block: 32px;
}

.results__empty p {
  max-width: 60ch;
  margin-top: 8px;
  color: var(--pb-ink-soft);
}

.results__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 24px;
}

.results__count {
  font-size: 1.0625rem;
  font-weight: 600;
}

.results__tools {
  display: flex;
  align-items: center;
  gap: 8px;
}

.results__sort {
  width: 150px;
}

/* The rows reach a little past the text, for their background */
.results__list {
  margin: 12px -8px 0;
  padding: 0;
  list-style: none;
}

.results__list li {
  border-top: 1px solid var(--pb-line);
}

.results__item--last {
  background: var(--pb-panel);
}

.result {
  display: block;
  padding: 12px 8px 13px;
  overflow-wrap: anywhere;
  text-decoration: none;
}

.result__title {
  display: block;
  font-family: var(--v-font-heading);
  font-size: 1.25rem;
  line-height: 1.3;
}

.result:visited {
  color: var(--pb-visited);
}

.result:hover .result__title {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: .15em;
}

.result__meta {
  display: block;
  margin-top: 2px;
  line-height: 1.4;
  color: var(--pb-ink-soft);
}

.result__id {
  color: var(--pb-ink);
}

.results__pagination {
  margin-top: 24px;
}
</style>
