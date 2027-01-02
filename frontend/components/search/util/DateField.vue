<template>
  <div class="date-range" role="group" :aria-label="label">
    <v-text-field
      v-model="beginValue"
      variant="outlined"
      density="compact"
      hide-details
      :disabled="disabled"
      :label="`${label}. ${t('common.from')}`"
      :placeholder="t('common.date_placeholder')"
      @change="validateBeginDate(beginValue)"
    />
    <v-text-field
      v-model="endValue"
      variant="outlined"
      density="compact"
      hide-details
      :disabled="disabled"
      :label="t('common.to')"
      :placeholder="t('common.date_placeholder')"
      @change="validateEndDate(endValue)"
    >
      <template #append-inner>
        <search-util-help-tooltip :text="hint" :label="label" />
      </template>
    </v-text-field>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  label: { type: String, default: '' },
  value: { type: Object, default: null },
  hint: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['update-begin-date', 'update-end-date'])

const { $notification } = useNuxtApp()
const { t } = useI18n()

const beginValue = ref(null)
const endValue = ref(null)

const PARTIAL_DATE_REGEXES = [
  /^\d{4}$/,
  /^\d{4}-(0[1-9]|1[0-2])$/,
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
  /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
  /^(0[1-9]|[12]\d|3[01])$/
]

watch(() => props.value, (newVal) => {
  beginValue.value = newVal?.begin || null
  endValue.value = newVal?.end || null
})

onMounted(() => {
  beginValue.value = props.value?.begin
  endValue.value = props.value?.end
})

function validateBeginDate (date) {
  beginValue.value = validateDate(date)
  emit('update-begin-date', beginValue.value)
}

function validateEndDate (date) {
  endValue.value = validateDate(date)
  emit('update-end-date', endValue.value)
}

function validateDate (date) {
  if (!date) return null
  if (!PARTIAL_DATE_REGEXES.some(r => r.test(date))) {
    $notification.error(t('search.form.common.date.error.invalid_date'))
    return null
  }
  const yearMatch = date.match(/^(\d{4})/)
  if (yearMatch) {
    const year = parseInt(yearMatch[1], 10)
    if (year > 2125) {
      $notification.error(t('search.form.common.date.error.invalid_year'))
      return null
    }
  }
  return date
}
</script>

<style scoped>
.date-range {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 8px;
}
</style>
