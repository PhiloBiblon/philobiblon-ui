<template>
  <v-autocomplete
    ref="field"
    v-model="selected"
    v-model:search="search"
    class="quick-search"
    :class="`quick-search--${size}`"
    variant="solo"
    flat
    hide-details
    hide-no-data
    menu-icon=""
    prepend-inner-icon="mdi-magnify"
    :density="size === 'hero' ? 'default' : 'compact'"
    :items="displayItems"
    item-value="id"
    item-title="title"
    :loading="loading"
    :autofocus="autofocus"
    :placeholder="t('wiki.search.placeholder')"
    :aria-label="t('wiki.search.placeholder')"
    :custom-filter="() => true"
    :item-props="({ desc, disabled }) => ({ subtitle: desc, disabled })"
    @update:model-value="onItemSelected"
  />
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { GLOBAL_SEARCH_VARS } from '~/service/query.templates'

defineProps({
  // 'bar' in the site header, 'hero' on the home page
  size: { type: String, default: 'bar' },
  autofocus: { type: Boolean, default: false }
})

const emit = defineEmits(['selected'])

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const router = useRouter()
const localePath = useLocalePath()

const DEBOUNCE_MS = 300

const field = ref(null)
const selected = ref(null)
const items = ref([])
const search = ref('')
const loading = ref(false)
const indexLoading = ref(false)
const debouncing = ref(false)
let debounceTimer = null
let lastRequestId = 0

const LABEL_MAX_DISPLAY = 80
const DESC_MAX_DISPLAY = 100

const displayItems = computed(() => {
  if (!search.value || search.value.length < 2 || loading.value || debouncing.value) {
    return []
  }
  if (items.value.length === 0) {
    // As an entry of the list: Vuetify opens the menu only when there is one
    const msg = indexLoading.value ? t('wiki.search.index_loading') : t('wiki.search.no_results')
    return [{ id: 'message', title: msg, disabled: true }]
  }
  return items.value
})

watch(search, (val) => {
  clearTimeout(debounceTimer)
  if (!val) {
    debouncing.value = false
    return
  }
  debouncing.value = true
  debounceTimer = setTimeout(() => searchItems(val), DEBOUNCE_MS)
})

async function searchItems (query) {
  debouncing.value = false
  if (query.length < 2) {
    items.value = []
    indexLoading.value = false
    return
  }

  const requestId = ++lastRequestId
  loading.value = true

  try {
    const res = await $wikibase.cachedSearch(
      $wikibase.$query.globalSearchQuery(),
      query,
      { searchVars: GLOBAL_SEARCH_VARS, hint: 'global', limit: 20, lang: locale.value }
    )
    if (requestId !== lastRequestId) return
    indexLoading.value = res.indexLoading
    items.value = res.indexLoading ? [] : customizeSearchData(exactIdFirst(res.results, query))
  } catch (error) {
    if (requestId === lastRequestId) notifyError(error)
  } finally {
    if (requestId === lastRequestId) loading.value = false
  }
}

// The search ranks by text: a record looked up by its whole PhiloBiblon ID goes on top.
function exactIdFirst (results, query) {
  const id = query.trim().toLowerCase()
  const isExact = item => item.value.pbid?.toLowerCase() === id
  return [...results.filter(isExact), ...results.filter(item => !isExact(item))]
}

function customizeSearchData (res) {
  return res.map(item => ({
    id: item.value.pbid,
    title: item.text.length > LABEL_MAX_DISPLAY
      ? item.text.substring(0, LABEL_MAX_DISPLAY) + '…'
      : item.text,
    // The pbid always leads the description: the same item can be catalogued under
    // several bibliographies (BETA/BITECA/BITAGAP) and appear more than once with an
    // identical label — the pbid is what tells those entries apart.
    desc: item.value.desc
      ? `${item.value.pbid} — ${truncate(item.value.desc, DESC_MAX_DISPLAY)}`
      : item.value.pbid
  }))
}

function truncate (text, maxLength) {
  return text.length > maxLength ? text.substring(0, maxLength) + '…' : text
}

function onItemSelected (id) {
  if (!id) return
  router.push(localePath(`/item/${id}`))
  emit('selected')
  // The field stays on screen after navigating: leave it empty for the next search.
  selected.value = null
  nextTick(() => {
    search.value = ''
    field.value?.blur()
  })
}
</script>

<style scoped>
.quick-search {
  width: 100%;
  max-width: 600px;
}

.quick-search :deep(.v-field) {
  color: var(--pb-ink);
  border-radius: 4px;
}

.quick-search :deep(.v-field--focused) {
  box-shadow: 0 0 0 3px rgb(255 255 255 / 45%);
}

.quick-search :deep(input::placeholder) {
  color: var(--pb-ink-soft);
  opacity: 1;
}

.quick-search--hero {
  max-width: 680px;
}

.quick-search--hero :deep(.v-field__input) {
  font-size: 1.1875rem;
}
</style>
