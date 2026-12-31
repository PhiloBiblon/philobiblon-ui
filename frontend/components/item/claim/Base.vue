<template>
  <div class="statement" tabindex="-1">
    <dt class="statement__property">
      <item-util-view-text-lang :value="propertyLabel" :tooltip="claim.property" />
    </dt>
    <dd class="statement__values">
      <item-claim-values
        v-if="claim.values.length > 0"
        :table="table"
        :claim="claim"
        :label="propertyLabel?.value"
        @delete-claim="emit('delete-claim', $event)"
      />
      <item-claim-add-value
        v-if="isEditing && isAllowedAddValue"
        :key="claim.values.length"
        :item="item"
        :value="claim?.values[0]?.mainsnak ?? { property: claim.property, datatype: claim.datatype }"
        :default-value="claim.values.length === 0 ? claim.defaultValue : null"
        :table="table"
        @create-claim="emit('create-claim', $event)"
      />
    </dd>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { WikibaseService } from '~/service/wikibase.service'

const props = defineProps({
  table: { type: String, required: true },
  item: { type: Object, default: null },
  claim: { type: Object, default: null }
})

const emit = defineEmits(['delete-claim', 'create-claim'])

const { $wikibase } = useNuxtApp()
const { locale } = useI18n()

const propertyLabel = ref(null)

const isEditing = useItemEditing()
const isAllowedAddValue = computed(() => props.claim.property !== WikibaseService.PROPERTY_NOTES)

onMounted(async () => {
  propertyLabel.value = await $wikibase.getEntityLabel(props.table, props.claim.property, locale.value)
})
</script>
