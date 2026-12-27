<template>
  <div class="all-width">
    <v-container v-if="showItem">
      <v-row class="back">
        <a class="link" @click="goTo(`/search/${table}/query`)">
          <v-tooltip location="right">
            <template #activator="{ props: tooltipProps }">
              <v-icon color="primary" size="large" v-bind="tooltipProps">
                mdi-reply
              </v-icon>
            </template>
            <span>{{ t("item.back") }}</span>
          </v-tooltip>
        </a>
      </v-row>
      <v-row>
        <v-col>
          <span v-if="isUserLogged">
            <item-util-edit-text-field :label="t('item.title')" :save="editLabel" :value="label.value" class="text-h4">
              <template #append>
                &nbsp;
                <a
                  class="text-subtitle-2 link"
                  :href="$wikibase.getQItemUrl(item.id)"
                  target="_blank"
                >{{ item.id }}</a>
              </template>
            </item-util-edit-text-field>
          </span>
          <span v-else class="text-h4">
            <item-util-view-text-lang :value="label" />
            &nbsp;
            <a
              class="text-subtitle-2 link"
              :href="$wikibase.getQItemUrl(item.id)"
              target="_blank"
            >{{ item.id }}</a>
          </span>
        </v-col>
      </v-row>
      <v-row class="pb-5">
        <span v-if="isUserLogged" class="full-width">
          <item-util-edit-text-field :label="t('item.description')" :save="editDescription" :value="description.value" class="text-subtitle-1" />
        </span>
        <span v-else class="text-subtitle-1">
          <v-col class="text-subtitle-1">
            <item-util-view-text-lang :value="description" />
          </v-col>
        </span>
      </v-row>
      <item-claims :table="table" :item="item" :claims="claimsOrdered" :template-claims="templateClaims" />
      <div v-if="hasRelatedTable" class="text-h6 mt-6">
        {{ t('item.related_items') }}
      </div>
      <item-related-tables :item-id="item.id" :table="table" @has-related-table="hasRelatedTable = $event" />
      <div v-if="hasNotes || isUserLogged" class="text-h6 mt-6">
        {{ t('item.notes') }}
      </div>
      <item-notes :item-id="item.id" @has-notes="hasNotes = $event" />
      <div class="text-h6 mt-6">
        {{ t('item.identifiers') }}
      </div>
      <item-claims :table="table" :item="item" :claims="externalIdClaims" />
    </v-container>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '~/stores/auth'
import { useBreadcrumbStore } from '~/stores/breadcrumb'
import { getBibliographyClaimValue } from '~/service/item-forms/engine.js'

const props = defineProps({
  id: { type: String, default: null },
  database: { type: String, required: true },
  table: { type: String, required: true },
  entity: { type: Object, default: null }
})

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const router = useRouter()
const localePath = useLocalePath()
const authStore = useAuthStore()
const breadcrumbStore = useBreadcrumbStore()

const item = ref(null)
const label = ref(null)
const description = ref(null)
const showItem = ref(false)
const claimsOrdered = ref([])
const externalIdClaims = ref([])
const templateClaims = ref([])
const hasRelatedTable = ref(false)
const hasNotes = ref(false)
let templateClaimsRequested = false

const isUserLogged = computed(() => authStore.isLogged)

watch(isUserLogged, async (isLogged) => {
  if (isLogged && item.value) {
    await appendTemplateClaims(item.value.claims).catch(notifyError)
  }
})

onMounted(async () => {
  if (props.id) {
    await getEntity()
  }
})

onBeforeUnmount(() => {
  breadcrumbStore.setClass('')
})

function goTo (path) {
  router.push(localePath(path))
}

async function getEntity () {
  try {
    const entity = props.entity ?? await $wikibase.getEntity(props.id, locale.value)
    item.value = entity
    label.value = await $wikibase.getValueByLang(entity.labels, locale.value)
    description.value = await $wikibase.getValueByLang(entity.descriptions, locale.value)
    setBreadCrumb(props.database, props.table, entity)
    showItem.value = true
    // Load every property the page needs in batches, so the per-claim lookups hit the cache
    await $wikibase.prefetchProperties(collectPropertyIds(entity.claims))
    handleClaims(entity)
  } catch (err) {
    notifyError(err)
  }
}

// Claim keys, qualifier keys and reference snak keys of every statement
function collectPropertyIds (claims) {
  const ids = new Set()
  for (const [property, statements] of Object.entries(claims ?? {})) {
    ids.add(property)
    for (const statement of statements) {
      Object.keys(statement.qualifiers ?? {}).forEach(id => ids.add(id))
      for (const reference of statement.references ?? []) {
        Object.keys(reference.snaks ?? {}).forEach(id => ids.add(id))
      }
    }
  }
  return [...ids]
}

async function handleClaims (entity) {
  const allClaims = await $wikibase.getOrderedClaims(props.table, entity.claims)
  for (const claim of allClaims) {
    const entityProperty = await $wikibase.getEntity(claim.property, locale.value)
    if (entityProperty.datatype === 'external-id') {
      externalIdClaims.value.push(claim)
    } else {
      claimsOrdered.value.push(claim)
    }
  }

  if (isUserLogged.value) {
    await appendTemplateClaims(entity.claims)
  }
}

async function appendTemplateClaims (existingClaims) {
  if (templateClaimsRequested) return
  templateClaimsRequested = true
  try {
    const template = await $wikibase.getClaimsOrderForNewItem(props.table)
    if (!template) return

    const existingPropertyIds = new Set(Object.keys(existingClaims))
    const missingPropIds = Object.keys(template).filter(id => !existingPropertyIds.has(id))
    if (!missingPropIds.length) return

    const entities = await $wikibase.getEntities(missingPropIds, locale.value)

    for (const propId of missingPropIds) {
      const entityProperty = entities[propId]
      if (!entityProperty?.datatype || entityProperty.datatype === 'external-id') continue

      const altLabel = await $wikibase.getEntityLabel(props.table, propId, locale.value)
      const defaultValue = propId === 'P131' ? getBibliographyClaimValue(props.database) : null

      templateClaims.value.push({
        default: true,
        property: {
          label: altLabel?.value ?? propId,
          id: propId,
          datatype: entityProperty.datatype
        },
        mainsnak: { property: propId },
        claimsValues: [],
        value: {
          property: propId,
          datatype: entityProperty.datatype,
          datavalue: { value: defaultValue }
        },
        qualifiers: [],
        references: []
      })
    }
  } catch (err) {
    templateClaimsRequested = false
    throw err
  }
}

function setBreadCrumb (database, table, entity) {
  breadcrumbStore.setItems(getBreadcrumbItems(database, table, entity))
  breadcrumbStore.setClass('large-font-breadcrumb')
  breadcrumbStore.setDatabase(database)
  breadcrumbStore.setTable(table)
}

function getBreadcrumbItems (database, table, entity) {
  return [
    {
      title: t('menu.item.search.label'),
      disabled: true
    },
    {
      title: t('menu.item.search.item.' + table + '.label'),
      disabled: false,
      to: localePath('/search/' + table + '/query')
    },
    {
      title: $wikibase.getPBID(entity, database, table),
      disabled: true
    }
  ]
}

function editLabel (labelValue) {
  return $wikibase.getWbEdit().label.set(
    { id: item.value.id, language: locale.value, value: labelValue },
    authStore.requestConfig
  )
}

function editDescription (descriptionValue) {
  return $wikibase.getWbEdit().description.set(
    { id: item.value.id, language: locale.value, value: descriptionValue },
    authStore.requestConfig
  )
}
</script>

