<template>
  <v-container v-if="items.length || loadError" class="mt-2">
    <div v-if="loadError">
      <div class="text-grey">
        {{ t(references.label) }}
      </div>
      <v-alert type="error" density="compact" class="mt-2">
        {{ t('messages.error.sparql_failed') }}
        <template #append>
          <v-btn variant="outlined" size="small" @click="load()">
            {{ t('common.retry') }}
          </v-btn>
        </template>
      </v-alert>
    </div>
    <template v-else>
      <div class="text-grey">
        {{ t(references.label) }} : {{ totalResults }} {{ t('common.items') }}
      </div>
      <item-related-ritem
        v-for="(value, index) in items"
        :key="`related-item-${index}-${value.item}`"
        :table="table"
        :item-id="itemId"
        :index="index + ((currentPage - 1) * resultsPerPage)"
        :value="value"
        class="mt-2"
      />
      <div class="text-center">
        <v-pagination
          v-if="totalResults > resultsPerPage"
          v-model="currentPage"
          :length="Math.ceil(totalResults / resultsPerPage)"
          :total-visible="3"
          density="compact"
          @update:model-value="changePage"
        />
      </div>
    </template>
  </v-container>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  itemId: { type: String, default: null },
  table: { type: String, required: true },
  references: { type: Object, default: null }
})

const emit = defineEmits(['has-related-table'])

const { $wikibase } = useNuxtApp()
const { t } = useI18n()

const items = ref([])
const currentPage = ref(1)
const totalResults = ref(0)
const loadError = ref(false)
const resultsPerPage = props.references?.resultsPerPage ?? 10

onMounted(async () => {
  if (props.itemId) {
    await load()
    emit('has-related-table', items.value.length > 0 || loadError.value)
  }
})

// Items and count fail together: either query failing marks the whole table as failed. No toast, since an
// item page runs many of these queries and a SPARQL outage would flood the screen.
async function load () {
  loadError.value = false
  try {
    const [fetchedItems, total] = await Promise.all([fetchItems(), count()])
    items.value = fetchedItems
    totalResults.value = total
  } catch (error) {
    console.error('Error loading related items:', error)
    loadError.value = true
  }
}

async function count () {
  const res = await $wikibase.runSparqlQuery(
    $wikibase.$query.getRelatedItemsCount(props.itemId, props.references.refTables), true
  )
  const raw = res.length === 0 ? null : res[0]
  const parsed = typeof raw === 'object' ? parseInt(raw?.total ?? '', 10) : parseInt(raw ?? '', 10)
  return Number.isNaN(parsed) ? 0 : parsed
}

function fetchItems () {
  return $wikibase.getRelatedItems(
    props.itemId, props.references.refTables, currentPage.value, resultsPerPage
  )
}

function changePage () {
  return load()
}
</script>
