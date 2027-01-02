<template>
  <li class="ritem">
    <NuxtLink :to="url" class="ritem__title">
      <item-util-view-text-lang v-if="label?.value" :value="label" />
      <template v-else>{{ pbid }}</template>
    </NuxtLink>
    <p class="ritem__meta">
      {{ pbid }}
      <template v-for="q in linkingQualifiers" :key="q.property"> · {{ q.propLabel }}: {{ q.valueDisplay }}</template>
    </p>
    <item-util-disclosure :label="t('item.show_details')">
      <item-claims :table="table" :item="item" :claims="claims" />
    </item-util-disclosure>
  </li>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  table: { type: String, required: true },
  value: { type: Object, default: null },
  itemId: { type: String, default: null }
})

const { $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const localePath = useLocalePath()

const label = ref(null)
const item = ref(null)
const claims = ref(null)
const linkingQualifiers = ref([])

let entityRequestId = 0

const pbid = computed(() => props.value.item_pbid)
const url = computed(() => localePath(`/item/${props.value.item}`))

onMounted(async () => {
  if (props.value.item) {
    await getEntity()
  }
})

watch(() => props.value.item, (newItem) => {
  if (newItem) {
    getEntity()
  } else {
    label.value = null
    item.value = null
    claims.value = null
    linkingQualifiers.value = []
  }
})

async function getEntity () {
  const requestId = ++entityRequestId
  try {
    const entity = await $wikibase.getEntity(props.value.item, locale.value)
    if (requestId !== entityRequestId) return
    item.value = entity
    claims.value = await $wikibase.getOrderedClaims(props.table, entity.claims)
    if (requestId !== entityRequestId) return
    label.value = $wikibase.getValueByLang(entity.labels, locale.value)
    linkingQualifiers.value = []
    if (props.itemId && props.table === 'bioid') {
      await extractLinkingQualifiers(entity.claims, requestId)
    }
  } catch (err) {
    notifyError(err)
  }
}

async function extractLinkingQualifiers (entityClaims, requestId) {
  for (const statements of Object.values(entityClaims || {})) {
    for (const stmt of statements) {
      if (stmt.mainsnak?.datavalue?.value?.id === props.itemId && stmt.qualifiers) {
        const order = stmt['qualifiers-order'] || Object.keys(stmt.qualifiers)
        const resolved = await Promise.all(
          order
            .filter(prop => stmt.qualifiers[prop]?.length)
            .map(async (prop) => {
              const propLabel = await $wikibase.getEntityLabel(props.table, prop, locale.value)
              const values = await Promise.all(
                stmt.qualifiers[prop].map(snak => $wikibase.formatQualifierSnak(snak, locale.value))
              )
              return {
                property: prop,
                propLabel: propLabel?.value || prop,
                valueDisplay: values.filter(Boolean).join(', ')
              }
            })
        )
        if (requestId === entityRequestId) {
          linkingQualifiers.value = resolved.filter(q => q.valueDisplay)
        }
        return
      }
    }
  }
}
</script>

<style scoped>
.ritem {
  padding-block: 8px;
}

.ritem + .ritem {
  border-top: 1px dotted var(--pb-line-strong);
}

.ritem__title {
  font-family: var(--v-font-heading);
  font-size: 1.1875rem;
  line-height: 1.3;
}

.ritem__meta {
  color: var(--pb-ink-soft);
}
</style>
