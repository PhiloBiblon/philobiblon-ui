<template>
  <section ref="section" class="related" tabindex="-1">
    <h3 class="related__title">
      {{ t(references.label) }}
      <span class="related__total">{{ total.toLocaleString(locale) }}</span>
    </h3>
    <item-util-load-error v-if="loadError" class="mt-2" @retry="load" />
    <v-skeleton-loader v-else-if="loading && !items.length" type="list-item-two-line@2" class="related__loading" />
    <ol v-else class="related__list" :aria-busy="loading">
      <item-related-ritem
        v-for="(value, index) in items"
        :key="`related-item-${index}-${value.item}`"
        :table="table"
        :item-id="itemId"
        :value="value"
      />
    </ol>
    <v-pagination
      v-if="total > resultsPerPage"
      v-model="currentPage"
      class="related__pagination"
      :length="Math.ceil(total / resultsPerPage)"
      :total-visible="3"
      density="comfortable"
      @update:model-value="changePage"
    />
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  itemId: { type: String, default: null },
  table: { type: String, required: true },
  references: { type: Object, default: null },
  total: { type: Number, required: true }
})

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()

const section = ref(null)
const items = ref([])
const loading = ref(true)
const currentPage = ref(1)
const loadError = ref(false)
const resultsPerPage = props.references?.resultsPerPage ?? 10

onMounted(async () => {
  if (props.itemId) {
    await load()
  }
})

// The total comes from the parent's count query (#616): only the items are fetched here. No toast, since an
// item page runs several of these queries and a SPARQL outage would flood the screen.
async function load () {
  loadError.value = false
  loading.value = true
  try {
    items.value = await fetchItems()
  } catch (error) {
    console.error('Error loading related items:', error)
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function fetchItems () {
  return $wikibase.getRelatedItems(
    props.itemId, props.references.refTables, currentPage.value, resultsPerPage
  )
}

async function changePage () {
  await load()
  // The pages differ in height: keep the start of the list in view.
  section.value?.scrollIntoView({ block: 'nearest' })
}
</script>

<style scoped>
.related {
  padding-block: 14px;
  border-top: 1px solid var(--pb-line);
}

.related__title {
  font-size: 1rem;
  font-weight: 650;
}

.related__total {
  margin-inline-start: 6px;
  font-weight: 400;
  color: var(--pb-ink-soft);
}

.related__loading :deep(.v-skeleton-loader__bone) {
  margin-inline-start: 0;
}

.related__list {
  padding: 0;
  list-style: none;
}

.related__list[aria-busy='true'] {
  opacity: .5;
}

.related__pagination {
  margin-top: 8px;
}
</style>
