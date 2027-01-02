<template>
  <component
    :is="multiline ? VTextarea : VTextField"
    ref="myTextField"
    v-model="currentText"
    density="compact"
    single-line
    autocomplete="off"
    v-bind="{ ...(multiline ? { rows: 1, autoGrow: true } : { type }), ...$attrs }"
    @keydown.enter="multiline && $event.preventDefault()"
    @blur="blur"
    @focus="focus"
    @update:model-value="handleInput"
  >
    <template v-for="(_, slotName) in $slots" #[slotName]="slotData">
      <slot :name="slotName" v-bind="slotData || {}" />
    </template>
    <template #append-inner>
      <!-- Pressing a button must not take the focus from the field: its buttons go away on blur -->
      <span class="field-actions" @mousedown.prevent>
        <item-util-action-button v-if="focussed && isEditable" icon="mdi-check" :label="t('common.save')" @click.stop="edit" />
        <item-util-action-button v-if="focussed" icon="mdi-close" :label="t('common.cancel')" @click.stop="restore" />
        <item-util-action-button v-if="focussed && isRemovable" icon="mdi-trash-can-outline" :label="t('common.remove')" @click.stop="deleteValue" />
      </span>
    </template>
  </component>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { VTextarea, VTextField } from 'vuetify/components'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  value: { type: String, default: null },
  type: { type: String, default: 'text' },
  // Grows with a long text, which is still a single paragraph
  multiline: { type: Boolean, default: false },
  save: { type: Function, default: null },
  delete: { type: Function, default: null },
  mode: { type: String, default: 'edit' }
})

const emit = defineEmits(['on-blur', 'new-value'])

const { $notification } = useNuxtApp()
const { t } = useI18n()
const { notifyError } = useNotifyError()

const myTextField = ref(null)
const currentText = ref(null)
const consolidatedText = ref(null)
const focussed = ref(false)

const isEditable = computed(() => props.mode === 'edit')
const isRemovable = computed(() => isEditable.value && !!props.delete)

watch(() => props.value, (newValue) => {
  // What is being typed stays when the stored value changes under it, e.g. on saving an earlier text
  const isTyping = focussed.value && currentText.value !== consolidatedText.value
  if (!isTyping) {
    currentText.value = newValue
  }
  consolidatedText.value = newValue
})

onMounted(() => {
  currentText.value = props.value
  consolidatedText.value = props.value
})

function blur () {
  focussed.value = false
  if (isEditable.value) {
    restore()
  }
  emit('on-blur', currentText.value)
}

function focus () {
  focussed.value = true
}

function handleInput () {
  emit('new-value', currentText.value)
}

async function edit () {
  const newText = currentText.value
  if (isEditable.value && props.save) {
    await props.save(newText, consolidatedText.value)
      .then((response) => {
        if (response) {
          if (!response.success) {
            throw new Error(response.info)
          }
          consolidatedText.value = newText
          // Leaving the field while it was being saved has put the old text back
          if (!focussed.value) {
            currentText.value = newText
            emit('new-value', newText)
          }
          $notification.success(t('messages.success.updated'))
        }
      })
      .catch((error) => {
        notifyError(error)
      })
  }
  // Leaving the field drops what is not saved: stay in it if more was typed while saving
  if (currentText.value === newText) {
    myTextField.value?.blur?.()
  }
}

function restore () {
  currentText.value = consolidatedText.value
  emit('new-value', currentText.value)
}

async function deleteValue () {
  if (!props.delete) {
    return
  }
  await props.delete()
    .then((response) => {
      if (response) {
        if (!response.success) {
          throw new Error(response.info)
        }
        $notification.success(t('messages.success.deleted'))
      }
    })
    .catch((error) => {
      notifyError(error)
    })
}
</script>

<style scoped>
.field-actions {
  display: flex;
}

:deep(.v-input__details) {
  display: none;
}
</style>
