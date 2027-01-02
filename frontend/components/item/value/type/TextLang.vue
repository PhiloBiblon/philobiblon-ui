<template>
  <div>
    <item-util-view-text-lang v-if="!isEditing" :value="valueToView" />
    <div v-else class="field-pair">
      <item-util-edit-text-field
        class="field-pair__main"
        :label="label"
        :value="consolidatedText"
        :save="editValue"
        :delete="deleteValue"
        :mode="mode"
        @new-value="newTextValue"
        @on-blur="onTextBlur"
      />
      <v-select
        v-model="valueToView_.language"
        class="field-pair__extra"
        item-title="title"
        item-value="value"
        :items="languages"
        :label="t('common.language')"
        density="compact"
        single-line
        hide-details
        @update:model-value="onChangeLanguage"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useCurrentRecordStore } from '~/stores/currentRecord'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  label: { type: String, default: null },
  valueToView: { type: Object, default: null },
  save: { type: Function, default: null },
  delete: { type: Function, default: null },
  mode: { type: String, default: 'edit' }
})

const emit = defineEmits(['on-blur', 'new-value'])

const { $notification, $wikibase } = useNuxtApp()
const { t, locale } = useI18n()
const { notifyError } = useNotifyError()
const currentRecordStore = useCurrentRecordStore()

// What the fields show, and what is stored: the text field must only get the latter, or it would
// take every key typed as already saved.
const valueToView_ = reactive({ ...props.valueToView })
const consolidatedText = ref(props.valueToView.value)
const consolidatedLanguage = ref(props.valueToView.language)

const FALLBACK_LANGUAGES = [
  { title: 'English', value: 'en' },
  { title: 'Español', value: 'es' },
  { title: 'Português', value: 'pt' },
  { title: 'Català', value: 'ca' },
  { title: 'Galego', value: 'gl' },
  { title: '-', value: 'und' }
]

const languages = ref([...FALLBACK_LANGUAGES])

const isEditing = useItemEditing()
const isEditable = computed(() => props.mode === 'edit')

onMounted(async () => {
  if (!isEditing.value || !props.valueToView?.property) return

  try {
    const config = await $wikibase.getControlledVocabularyConfig(
      currentRecordStore.table,
      currentRecordStore.database
    )
    const propConfig = config?.[props.valueToView.property]
    if (!propConfig?.query) return

    // NOTE: the query text is parsed with a regex to extract wd:Qxxxx tokens —
    // it is NOT executed as SPARQL. The Ui_ControlledVocabulary entry for this
    // property must list language Q-items as literals (e.g. VALUES ?item { wd:Q11149 ... }),
    // not as a class query, or the regex will produce no matches and fall back to the hardcoded list.
    const qids = [...propConfig.query.matchAll(/wd:(Q\d+)/g)].map(([, qid]) => qid)
    if (qids.length === 0) return

    // Fetch entities to read P822 (ISO 639-1 code) and labels directly from FactGrid,
    // so adding a new language Q-item to the wiki config requires no code change.
    const entities = await $wikibase.getEntities(qids, locale.value)

    const seen = new Set()
    const mapped = []
    for (const qid of qids) {
      const entity = entities[qid]
      const code = entity?.claims?.P822?.[0]?.mainsnak?.datavalue?.value
      if (!code) {
        console.warn(`[TextLang] Q-item ${qid} has no P822 (ISO 639-1) claim — skipping`)
        continue
      }
      if (seen.has(code)) continue
      seen.add(code)
      const title = entity.labels?.[locale.value]?.value || entity.labels?.en?.value || code
      mapped.push({ title, value: code })
    }
    if (mapped.length === 0) return

    mapped.push({ title: '-', value: 'und' })
    languages.value = mapped

    if (!valueToView_.language && propConfig.default_value) {
      const defaultEntity = entities[propConfig.default_value]
      const defaultCode = defaultEntity?.claims?.P822?.[0]?.mainsnak?.datavalue?.value
      if (defaultCode && mapped.some(m => m.value === defaultCode)) {
        valueToView_.language = defaultCode
        consolidatedLanguage.value = defaultCode
        emit('new-value', getMonolingualTextNewValue(valueToView_.value))
      }
    }
  } catch (err) {
    console.error('[TextLang] Failed to load language options from FactGrid:', err)
  }
})

// Listeners store the on-blur payload as the datavalue (extra values in AddValue, qualifiers), so
// it must be the full monolingualtext, not the bare text of the inner field (#613).
function onTextBlur (value) {
  valueToView_.value = value
  emit('on-blur', getMonolingualTextNewValue(value))
}

function newTextValue (value) {
  valueToView_.value = value
  emit('new-value', getMonolingualTextNewValue(valueToView_.value))
}

function onChangeLanguage () {
  if (isEditable.value) {
    // What is sent: the fields can change while it is being saved
    const { value: text, language } = valueToView_
    props.save(getMonolingualTextValue(text, consolidatedText.value))
      .then((response) => {
        if (response) {
          if (!response.success) {
            throw new Error(response.info)
          }
          consolidatedLanguage.value = language
          consolidatedText.value = text
          $notification.success(t('messages.success.updated'))
        }
      })
      .catch((error) => {
        valueToView_.language = consolidatedLanguage.value
        notifyError(error)
      })
  }
  emit('new-value', getMonolingualTextNewValue(valueToView_.value))
}

async function editValue (newValue, oldValue) {
  const response = await props.save(getMonolingualTextValue(newValue, oldValue))
  if (response?.success) {
    consolidatedText.value = newValue
  }
  return response
}

function getMonolingualTextValue (newValue, oldValue) {
  return {
    validation: { valid: true },
    values: {
      oldValue: {
        text: oldValue,
        language: consolidatedLanguage.value
      },
      newValue: getMonolingualTextNewValue(newValue)
    }
  }
}

function getMonolingualTextNewValue (value) {
  return {
    text: value,
    language: valueToView_.language
  }
}

function deleteValue () {
  return props.delete()
}
</script>
