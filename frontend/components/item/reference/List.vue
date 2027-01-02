<template>
  <div v-if="valueToView && snaks.length" :key="valueToView.hash" class="reference">
    <dl>
      <div v-for="(item, index) in snaks" :key="item.property" class="reference__row">
        <dt>{{ item.propertyLabel.value }}</dt>
        <dd>
          <item-reference-values
            :key="`${valueToView.hash}-${index}`"
            :claim="claim"
            :values="item.data"
            :label="item.propertyLabel.value"
            :reference="valueToView"
            @create-reference="updateReference($event)"
            @delete-reference="emit('delete-reference', $event)"
          />
        </dd>
      </div>
    </dl>
    <item-reference-create
      v-if="isEditing"
      :key="valueToView.hash"
      :claim="claim"
      :value="valueToView"
      :table="table"
      @create-reference="updateReference($event)"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  claim: { type: Object, required: true },
  value: { type: Object, required: true },
  table: { type: String, default: null }
})

const emit = defineEmits(['delete-reference'])

const { $wikibase } = useNuxtApp()
const { locale } = useI18n()

const properties = ref([])
const valueToView = ref(null)

const isEditing = useItemEditing()

const snaks = computed(() => {
  if (!valueToView.value) { return [] }
  return Object.entries(valueToView.value.snaks).map(([key, value]) => ({
    property: key,
    propertyLabel: properties.value.find(item => item.property === key)?.label || key,
    data: value.map(item => ({
      ...item,
      reference_hash: valueToView.value.hash
    }))
  }))
})

onMounted(async () => {
  valueToView.value = props.value
  await getProperties()
})

async function getProperties () {
  const referenceKeys = Object.keys(valueToView.value.snaks ?? {})

  const referenceKeysOrdered = Array.from(referenceKeys).sort((a, b) => {
    return valueToView.value['snaks-order'] ? valueToView.value['snaks-order'].indexOf(a) - valueToView.value['snaks-order'].indexOf(b) : -1
  })
  const headerPromises = referenceKeysOrdered.map(async (property) => {
    return {
      property,
      label: await $wikibase.getEntityLabel(props.table, property, locale.value)
    }
  })
  properties.value = await Promise.all(headerPromises)
}

async function updateReference (data) {
  valueToView.value = data.reference ?? data
  await getProperties()
}
</script>

<style scoped>
.reference + .reference {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dotted var(--pb-line-strong);
}

.reference__row {
  display: grid;
  grid-template-columns: minmax(110px, 170px) minmax(0, 1fr);
  gap: 0 16px;
  padding-block: 2px;
}

.reference__row dt {
  line-height: 1.5;
  color: var(--pb-ink-soft);
}
</style>
