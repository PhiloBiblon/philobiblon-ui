<template>
  <div>
    <!-- An executed search: what was asked, and how to change it -->
    <div v-if="showResults" class="search-summary">
      <ul class="search-summary__filters">
        <li class="search-summary__filter">
          <span class="search-summary__label">{{ t('search.form.common.group.label') }}</span>
          {{ groupText }}
        </li>
        <li v-for="filter in activeFilters" :key="filter.key" class="search-summary__filter">
          <span class="search-summary__label">{{ t(filter.label) }}</span>
          {{ getFilterText(filter) }}
          <v-btn
            icon="mdi-close"
            variant="text"
            size="x-small"
            class="search-summary__remove"
            :aria-label="t('search.button.remove_filter', { filter: t(filter.label) })"
            :title="t('search.button.remove_filter', { filter: t(filter.label) })"
            @click="removeFilter(filter.key)"
          />
        </li>
      </ul>
      <div class="search-summary__actions">
        <v-btn variant="outlined" prepend-icon="mdi-tune-variant" @click="back">
          {{ t('search.button.edit') }}
        </v-btn>
        <v-btn variant="text" @click="clear">
          {{ t('search.button.new_search') }}
        </v-btn>
      </div>
    </div>

    <v-form v-show="!showResults" ref="searchForm" class="search-form" @submit.prevent>
      <div class="search-form__scope">
        <v-radio-group
          v-model="searchGroup.value"
          class="inline-radios"
          inline
          hide-details
          density="compact"
          :label="t('search.form.common.group.label')"
          @update:model-value="onGroupChange"
        >
          <v-radio v-for="group in groups" :key="group.value" :value="group.value">
            <template #label>
              <span class="inline-radios__text">
                {{ group.text }}
                <span v-if="group.language" class="inline-radios__note">{{ group.language }}</span>
              </span>
            </template>
          </v-radio>
        </v-radio-group>
        <v-select
          v-if="isBitagapSelected"
          v-model="bitagapGroup.value"
          class="search-form__subgroup"
          variant="outlined"
          density="compact"
          hide-details
          :items="bitagapOptions"
          item-title="text"
          item-value="value"
          :label="t('search.form.common.bitagap_group.label')"
        />
      </div>

      <template v-for="(section) in form.section" :key="`section-${section}`">
        <v-btn
          v-if="!isPrimarySection(section) && existsSectionFilters(section)"
          variant="text"
          color="primary"
          class="search-form__toggle"
          :append-icon="isSectionDisplayed(section) ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          :aria-expanded="isSectionDisplayed(section)"
          @click="toggleSectionDisplay(section)"
        >
          {{ t(`search.form.common.section.${section}`) }}
        </v-btn>
        <div v-if="isSectionDisplayed(section)" class="search-form__fields">
          <template v-for="(item, name) in getInputsBySection(section)" :key="'i-' + name">
            <template v-if="(item.active && !item.permanent && item.visible)">
              <search-util-text-field
                v-if="item.type === 'text'"
                v-model="item.value"
                :label="t(item.label)"
                :hint="t(item.hint)"
                :disabled="item.disabled"
              />
              <search-util-autocomplete-field
                v-if="item.type === 'autocomplete'"
                :id="'auto-' + name"
                :name="name"
                :value="item.value"
                :label="t(item.label)"
                :hint="t(item.hint)"
                :disabled="item.disabled"
                :table="table"
                :database="searchGroup.value"
                :bitagap-group="bitagapGroup.value"
                :autocomplete="item.autocomplete"
                @click.stop
                @reset-value="(val) => item.value = val"
              />
              <search-util-date-field
                v-if="item.type === 'date'"
                :value="item.value"
                :label="t(item.label)"
                :hint="t(item.hint)"
                :disabled="item.disabled"
                @update-begin-date="item.value['begin'] = $event"
                @update-end-date="item.value['end'] = $event"
              />
            </template>
          </template>
        </div>
      </template>

      <div class="search-form__actions">
        <v-btn
          ref="searchBtn"
          color="primary"
          variant="flat"
          size="large"
          prepend-icon="mdi-magnify"
          @click="search"
        >
          {{ t('search.button.search') }}
        </v-btn>
        <v-btn variant="text" size="large" @click="clear">
          {{ t('search.button.clear') }}
        </v-btn>
        <v-radio-group
          v-model="searchType.value"
          class="inline-radios search-form__words"
          inline
          hide-details
          density="compact"
          :aria-label="t('search.form.common.search_type.label')"
        >
          <v-radio :value="true" :label="t('search.form.common.search_type.all_words')" />
          <v-radio :value="false" :label="t('search.form.common.search_type.any_word')" />
        </v-radio-group>
      </div>
    </v-form>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { getActiveFilters, getEmptyValue } from '~/service/search-filters'
import { useQueryStatusStore } from '~/stores/queryStatus'

const props = defineProps({
  table: { type: String, required: true },
  form: { type: Object, default: null }
})

const emit = defineEmits(['on-search', 'back-search', 'clear-search'])

const { t } = useI18n()
const queryStatusStore = useQueryStatusStore()
const defaultBibliography = useDefaultBibliography()

const searchGroup = reactive(props.form.input.group)
const searchType = reactive(props.form.input.search_type)
const bitagapGroup = reactive(props.form.input.bitagap_group)
const filtersBySection = reactive(groupFiltersBySection(props.form))
const showResults = ref(false)
const isBitagapSelected = ref(false)
const searchForm = ref(null)
const searchBtn = ref(null)

const groups = computed(() => [
  { text: 'BETA', value: 'BETA', language: t('search.form.common.group.beta') },
  { text: 'BITAGAP', value: 'BITAGAP', language: t('search.form.common.group.bitagap') },
  { text: 'BITECA', value: 'BITECA', language: t('search.form.common.group.biteca') },
  { text: t('search.form.common.group_all.label'), value: 'ALL' }
])

const activeFilters = computed(() => getActiveFilters(props.form))
const groupText = computed(() => {
  const group = groups.value.find(option => option.value === searchGroup.value)?.text
  const subgroup = isBitagapSelected.value
    ? bitagapOptions.value.find(option => option.value === bitagapGroup.value)?.text
    : null
  return subgroup ? `${group} (${subgroup})` : group
})

const bitagapOptions = computed(() => [
  { text: t('search.form.common.bitagap_group.options.all'), value: 'ALL' },
  { text: t('search.form.common.bitagap_group.options.original'), value: 'ORIG' },
  { text: t('search.form.common.bitagap_group.options.cartas'), value: 'CARTAS' }
])

watch(showResults, (newValue) => {
  queryStatusStore.setShowResults(newValue)
})

if (queryStatusStore.showResults) {
  showResults.value = queryStatusStore.showResults
}
if (searchGroup.value === 'BITAGAP') {
  if (!['libid', 'copid'].includes(props.table)) {
    isBitagapSelected.value = true
    bitagapGroup.value = 'ORIG'
  } else {
    bitagapGroup.value = 'ALL'
  }
}
loadDefaultBibliography()

onMounted(() => {
  calculateSectionsToDisplay()
  window.addEventListener('keydown', keyDownHandler)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', keyDownHandler)
})

function calculateSectionsToDisplay () {
  Object.keys(filtersBySection).forEach((section) => {
    filtersBySection[section].show = existsSectionFiltersSelected(section)
  })
}

function existsSectionFiltersSelected (section) {
  return Object.values(props.form.input).some(item => item.section === section && isFieldValueNotEmpty(item.value))
}

function getInputsBySection (section) {
  return filtersBySection[section].input.reduce((acc, key) => {
    if (key in props.form.input) {
      acc[key] = props.form.input[key]
    }
    return acc
  }, {})
}

function isPrimarySection (section) {
  return section === 'primary'
}

function isSectionDisplayed (section) {
  return isPrimarySection(section) || filtersBySection[section].show
}

function toggleSectionDisplay (section) {
  filtersBySection[section].show = !filtersBySection[section].show
}

function groupFiltersBySection (form) {
  const result = {}
  Object.entries(form.input).forEach(([key, value]) => {
    const section = value.section
    if (section) {
      if (!result[section]) {
        result[section] = { input: [], show: false }
      }
      result[section].input.push(key)
    }
  })
  return result
}

function existsSectionFilters (section) {
  return Object.values(props.form.input).some(item => item.section === section)
}

// Enter runs the search from anywhere in the form, except where the key has its own use: the
// autocompletes (it picks an option), buttons and links. Fields outside the form, such as the
// quick search of the site header, are not ours.
function keyDownHandler (event) {
  if (event.code !== 'Enter' || showResults.value) {
    return
  }
  const active = document.activeElement
  const isOutside = active && active !== document.body && !searchForm.value?.$el.contains(active)
  if (isOutside || active?.id?.startsWith('auto') || active?.closest('button, a')) {
    return
  }
  searchBtn.value?.$el.focus()
  search()
}

function search () {
  for (const key in props.form.input) {
    const item = props.form.input[key]
    if (!item.value ||
      (item.value instanceof Object && Object.keys(item.value).length === 0)) {
      item.visible = false
      if (item.type === 'autocomplete') {
        item.value = ''
      }
    }
    item.disabled = true
  }
  showResults.value = true
  emit('on-search', props.form)
}

// Drops one filter of an executed search and repeats it with the rest.
function removeFilter (key) {
  const item = props.form.input[key]
  item.value = getEmptyValue(item)
  if (activeFilters.value.length === 0) {
    back()
    return
  }
  queryStatusStore.setPage(1)
  search()
}

function getFilterText ({ text, from, to }) {
  if (text) return text
  if (from && to) return `${from} – ${to}`
  return from ? `${t('common.from')} ${from}` : `${t('common.to')} ${to}`
}

function back () {
  for (const key in props.form.input) {
    const item = props.form.input[key]
    item.visible = true
    item.disabled = false
  }
  showResults.value = false
  calculateSectionsToDisplay()
  queryStatusStore.setForm(JSON.parse(JSON.stringify(props.form)))
  emit('back-search')
}

function clear () {
  for (const key in props.form.input) {
    const item = props.form.input[key]
    item.value = getEmptyValue(item)
    item.visible = true
    item.disabled = false
  }
  searchGroup.value = 'ALL'
  isBitagapSelected.value = false
  bitagapGroup.value = 'ALL'
  searchType.value = true
  showResults.value = false
  calculateSectionsToDisplay()
  queryStatusStore.setForm(null)
  emit('clear-search')
}

function isFieldValueNotEmpty (item) {
  if (typeof item === 'string' && item !== '') {
    return true
  }
  if (typeof item === 'object' && item != null && Object.keys(item).length > 0) {
    return true
  }
  return false
}

function onGroupChange (newDatabase) {
  if (newDatabase === 'BITAGAP' && !['libid', 'copid'].includes(props.table)) {
    isBitagapSelected.value = true
    bitagapGroup.value = 'ORIG'
  } else {
    isBitagapSelected.value = false
    bitagapGroup.value = 'ALL'
  }
  saveDefaultBibliography(newDatabase)
}

function loadDefaultBibliography () {
  if (searchGroup.value === 'ALL') {
    const savedBibliography = defaultBibliography.load()
    if (savedBibliography) {
      searchGroup.value = savedBibliography
      onGroupChange(savedBibliography)
    }
  }
}

function saveDefaultBibliography (bibliography) {
  defaultBibliography.save(bibliography)
}

defineExpose({ back })
</script>

<style scoped>
.search-form__scope {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 32px;
  padding-block: 14px;
  border-top: 1px solid var(--pb-line);
}

.search-form__subgroup {
  flex: 0 1 200px;
}

.search-form__fields {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
  gap: 16px 20px;
  padding-block: 8px 16px;
}

.search-form__toggle {
  margin-inline-start: -16px;
}

.search-form__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding-top: 16px;
  border-top: 1px solid var(--pb-line);
}

@media (min-width: 600px) {
  .search-form__words {
    margin-inline-start: 16px;
  }
}

.search-summary {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 24px;
  padding: 14px 16px;
  background: var(--pb-panel);
  border-radius: 6px;
}

.search-summary__filters {
  display: flex;
  flex: 1 1 340px;
  flex-wrap: wrap;
  gap: 4px 24px;
  padding: 6px 0 0;
  list-style: none;
}

.search-summary__filter {
  overflow-wrap: anywhere;
}

.search-summary__label {
  margin-inline-end: 4px;
  color: var(--pb-ink-soft);
}

.search-summary__remove {
  width: 24px;
  height: 24px;
  margin-top: -2px;
}

.search-summary__remove :deep(.v-icon) {
  font-size: 16px;
}

.search-summary__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
