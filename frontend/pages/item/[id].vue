<template>
  <div>
    <item-base v-if="itemId" :id="itemId" :database="database" :table="table" :entity="entity" />
    <div v-else class="wrap">
      <item-skeleton v-if="loading" />
      <div v-else class="item-error">
        <h1 class="section-heading">{{ errorMessage }}</h1>
        <v-btn color="primary" variant="flat" class="mt-6" :to="localePath('/wiki/Welcome')">
          {{ t('error.home') }}
        </v-btn>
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

const database = ref(null)
const table = ref(null)
const itemId = ref(null)
const entity = ref(null)
const loading = ref(true)
const errorMessage = ref(null)

// Not awaited: the page shows its skeleton at once instead of leaving the previous one on screen.
load(route.params.id)

async function load (paramId) {
  if ($wikibase.getQItemPattern().test(paramId.toUpperCase())) {
    await setParametersFromQItem(paramId)
  } else if ($wikibase.getPBIDPattern().test(paramId)) {
    await setParametersFromPBID(paramId)
  } else {
    errorMessage.value = t('item.messages.invalid_id')
  }
  loading.value = false
}

async function setParametersFromQItem (qItem) {
  database.value = route.query.database
  table.value = route.query.table

  try {
    const fetchedEntity = route.query.justCreated
      ? await $wikibase.getEntityWithRetry(qItem, locale.value)
      : await $wikibase.getEntity(qItem, locale.value)
    const pbid = $wikibase.getPBID(fetchedEntity, database.value, table.value)
    if (!pbid) {
      errorMessage.value = t('item.messages.not_found')
    } else {
      const parsedPBID = $wikibase.parsePBID(pbid)
      if (!database.value || database.value === 'ALL') {
        database.value = parsedPBID.group
      }
      if (!table.value) {
        table.value = parsedPBID.tableid
      }
      entity.value = fetchedEntity
      itemId.value = qItem.toUpperCase()
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = route.query.justCreated
      ? t('item.messages.load_after_create_failed')
      : t('item.messages.not_found')
  }
}

async function setParametersFromPBID (pbid) {
  try {
    const qItem = await $wikibase.getEntityFromPBID(pbid)
    if (qItem === null) {
      errorMessage.value = t('item.messages.not_found')
    } else {
      const parsedPBID = $wikibase.parsePBID(pbid)
      database.value = parsedPBID.group
      table.value = parsedPBID.tableid
      itemId.value = qItem
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = t('messages.error.sparql_failed')
  }
}
</script>

<style scoped>
.item-error {
  padding-block: 48px;
}
</style>
