<template>
  <div>
    <div ref="editorContainer" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import Quill from 'quill/dist/quill.js'
import 'quill/dist/quill.snow.css'

const props = defineProps({
  value: { type: String, default: null },
  save: { type: Function, required: true }
})

const { $notification } = useNuxtApp()
const { t } = useI18n()
const { notifyError } = useNotifyError()

const editorContainer = ref(null)
let quill = null

onMounted(() => {
  initQuill()
})

function initQuill () {
  quill = new Quill(editorContainer.value, {
    theme: 'snow',
    placeholder: t('item.notes_placeholder'),
    modules: {
      toolbar: [
        ['bold', 'italic', 'underline', 'strike'],
        [{ header: 1 }, { header: 2 }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        ['link', 'image'],
        [{ align: [] }]
      ]
    }
  })

  quill.root.innerHTML = props.value
  insertCustomButtons()
}

function insertCustomButtons () {
  const toolbarModule = quill.getModule('toolbar')
  const toolbar = toolbarModule.container

  if (toolbar) {
    // Quill names its buttons for screen readers, except this menu
    toolbar.querySelector('.ql-align .ql-picker-label')?.setAttribute('aria-label', t('item.notes_align'))

    const customButtonsContainer = document.createElement('div')
    customButtonsContainer.classList.add('custom-buttons-container')
    toolbar.appendChild(customButtonsContainer)

    const checkButton = createButton('edit', 'mdi mdi-check')
    checkButton.title = t('common.save')

    const closeButton = createButton('restore', 'mdi mdi-close')
    closeButton.title = t('common.cancel')

    customButtonsContainer.appendChild(checkButton)
    customButtonsContainer.appendChild(closeButton)
  }
}

function createButton (type, icon) {
  const button = document.createElement('button')
  button.classList.add('ql-custom-button')
  button.setAttribute('type', 'button')
  button.innerHTML = `<i class="${icon}"></i>`

  button.addEventListener('click', () => {
    if (type === 'edit') { edit() } else { restore() }
  })
  return button
}

async function edit () {
  if (quill.root.innerHTML === props.value) {
    return
  }

  await props.save(quill.root.innerHTML, props.value)
    .then((response) => {
      if (response) {
        if (response.error && response.error.info) {
          throw new Error(response.error.info)
        }
        $notification.success(t('messages.success.updated'))
      }
    })
    .catch((error) => {
      notifyError(error)
    })
}

function restore () {
  quill.root.innerHTML = props.value
}
</script>

<style scoped>
:deep(.ql-toolbar) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  font-family: inherit;
  background: var(--pb-panel);
  border-color: var(--pb-line-strong);
  border-radius: 4px 4px 0 0;
}

:deep(.ql-container) {
  font-family: inherit;
  font-size: 1.0625rem;
  border-color: var(--pb-line-strong);
  border-radius: 0 0 4px 4px;
}

:deep(.ql-editor) {
  min-height: 120px;
}

:deep(.ql-editor.ql-blank::before) {
  font-style: normal;
  color: var(--pb-ink-soft);
}

:deep(.custom-buttons-container) {
  display: flex;
  margin-inline-start: auto;
}

:deep(.ql-custom-button) {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  color: var(--pb-ink-soft);
}

:deep(.ql-custom-button:hover) {
  color: var(--pb-rubric);
}

:deep(.ql-custom-button .mdi) {
  font-size: 21px;
  line-height: 1;
}
</style>
