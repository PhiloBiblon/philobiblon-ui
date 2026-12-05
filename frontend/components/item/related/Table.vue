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
        {{ t(references.label) }} : {{ total }} {{ t('common.items') }}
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
          v-if="total > resultsPerPage"
          v-model="currentPage"
          :length="Math.ceil(total / resultsPerPage)"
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
  references: { type: Object, default: null },
  total: { type: Number, required: true }
})

const { $wikibase } = useNuxtApp()
const { t } = useI18n()

const items = ref([])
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
  try {
    items.value = await fetchItems()
  } catch (error) {
    console.error('Error loading related items:', error)
    loadError.value = true
  }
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
