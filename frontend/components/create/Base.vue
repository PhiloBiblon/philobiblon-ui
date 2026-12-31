<template>
  <div class="wrap">
    <page-heading
      :title="`${t('common.create')}: ${t(`menu.item.search.item.${table}.label`)}`"
      :subtitle="t(`menu.item.search.item.${table}.desc`)"
    />
    <v-radio-group
      v-if="showGroups"
      v-model="database"
      class="inline-radios create-scope"
      inline
      hide-details
      density="compact"
      :label="t('search.form.common.group.label')"
      @update:model-value="defaultBibliography.save"
    >
      <v-radio v-for="group in groups" :key="'g-' + group" :label="group" :value="group" />
    </v-radio-group>
    <item-create
      :key="database"
      :table="table"
      :database="database"
    />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCurrentRecordStore } from '~/stores/currentRecord'

const props = defineProps({
  table: { type: String, default: null }
})

const { t } = useI18n()
const route = useRoute()
const currentRecordStore = useCurrentRecordStore()

const database = ref('BETA')
const showGroups = ref(false)
const groups = ['BETA', 'BITAGAP', 'BITECA']

useHead({ title: () => `${t('common.create')}: ${t(`menu.item.search.item.${props.table}.label`)}` })

const draft = useItemDraft(props.table)
const defaultBibliography = useDefaultBibliography()

watch(() => route.query.database, (val) => {
  if (groups.includes(val)) {
    database.value = val
    showGroups.value = false
  } else if (val == null || val === '') {
    // No database in the URL (e.g. returning from an OAuth re-login): recover it
    // from a saved draft so the create form remounts in the same context.
    const savedDatabase = draft.load()?.database
    if (groups.includes(savedDatabase)) {
      database.value = savedDatabase
      showGroups.value = false
    } else {
      // Preselect the bibliography last used in a search, keeping the selector
      // visible so the user can still pick another one (#430).
      database.value = defaultBibliography.load() || 'BETA'
      showGroups.value = true
    }
  } else {
    // Explicit but invalid database value: show the selector, never a stale draft.
    showGroups.value = true
  }
}, { immediate: true })

watch(database, (value) => {
  currentRecordStore.set({ database: value, table: props.table })
}, { immediate: true })
</script>

<style scoped>
.create-scope {
  padding-block: 14px;
  border-top: 1px solid var(--pb-line);
}
</style>
