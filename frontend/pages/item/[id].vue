<template>
  <div>
    <item-base v-if="itemId" :id="itemId" :database="database" :table="table" :entity="entity" />
    <div v-else class="wrap">
      <item-skeleton v-if="loading" />
      <div v-else class="item-error">
        <h1 class="section-heading">{{ errorMessage }}</h1>
        <div class="d-flex flex-wrap ga-3 mt-6">
          <v-btn v-if="canRetry" color="primary" variant="flat" @click="load">
            {{ t('common.retry') }}
          </v-btn>
          <v-btn color="primary" :variant="canRetry ? 'outlined' : 'flat'" :to="localePath('/wiki/Welcome')">
            {{ t('error.home') }}
          </v-btn>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const paramId = route.params.id

const database = ref(null)
const table = ref(null)
const itemId = ref(null)
const entity = ref(null)
const loading = ref(true)
const errorMessage = ref(null)
const canRetry = ref(false)

// Not awaited: the page shows its skeleton at once instead of leaving the previous one on screen.
load()

async function load () {
  loading.value = true
  canRetry.value = false
  try {
    if ($wikibase.getQItemPattern().test(paramId.toUpperCase())) {
      await setParametersFromQItem(paramId.toUpperCase())
    } else if ($wikibase.getPBIDPattern().test(paramId)) {
      await setParametersFromPBID(paramId)
    } else {
      errorMessage.value = t('item.messages.invalid_id')
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = route.query.justCreated
      ? t('item.messages.load_after_create_failed')
      : t('messages.error.sparql_failed')
    canRetry.value = true
  }
  loading.value = false
}

async function setParametersFromQItem (qItem) {
  const fetchedEntity = route.query.justCreated
    ? await $wikibase.getEntityWithRetry(qItem, locale.value)
    : await $wikibase.getEntity(qItem, locale.value)
  const exists = fetchedEntity.missing === undefined
  const pbid = exists ? $wikibase.getPBID(fetchedEntity, route.query.database, route.query.table) : null
  if (!pbid) {
    errorMessage.value = t('item.messages.not_found')
    return
  }
  const parsedPBID = $wikibase.parsePBID(pbid)
  const { database: queryDatabase, table: queryTable } = route.query
  database.value = queryDatabase && queryDatabase !== 'ALL' ? queryDatabase : parsedPBID.group
  table.value = queryTable || parsedPBID.tableid
  entity.value = fetchedEntity
  itemId.value = qItem
}

async function setParametersFromPBID (pbid) {
  const qItem = await $wikibase.getEntityFromPBID(pbid)
  if (qItem === null) {
    errorMessage.value = t('item.messages.not_found')
    return
  }
  const parsedPBID = $wikibase.parsePBID(pbid)
  database.value = parsedPBID.group
  table.value = parsedPBID.tableid
  itemId.value = qItem
}
</script>

<style scoped>
.item-error {
  padding-block: 48px;
}
</style>
