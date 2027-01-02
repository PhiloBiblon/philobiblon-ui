<template>
  <!-- Without the editor: saving it empty would replace the notes that could not be read -->
  <item-util-load-error v-if="loadError" @retry="load" />
  <div v-else-if="!loadingContent" class="notes">
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="!isEditing && contentView" class="prose notes__text" v-html="contentView" />
    <item-util-edit-quill-field v-else-if="isEditing" :save="editValue" :value="content?.value" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  itemId: { type: String, default: null }
})

const emit = defineEmits(['has-notes'])

const { $notification, $wikibase, $sanitize } = useNuxtApp()
const { t } = useI18n()
const { notifyError } = useNotifyError()
const config = useRuntimeConfig().public

const content = ref(null)
const loadingContent = ref(true)
const loadError = ref(false)

const isEditing = useItemEditing()
const contentView = computed(() => $sanitize(content.value?.value))

onMounted(load)

async function load () {
  loadingContent.value = true
  loadError.value = false
  try {
    content.value = await $wikibase.getDiscussionPage(props.itemId, true)
    emit('has-notes', !!content.value?.value)
    if (content.value?.value) {
      content.value.value = convertWikiLinksToHtml(content.value.value)
    }
  } catch (error) {
    console.error(error)
    loadError.value = true
    emit('has-notes', true)
  } finally {
    loadingContent.value = false
  }
}

async function editValue (value) {
  try {
    value = convertHtmlLinksToWiki(value)
    const response = await $wikibase.updateDiscussionPage(props.itemId, value)
    if (response.status === 200) {
      const data = await response.json()
      if (data.edit?.result === 'Success') {
        content.value.value = value
        $notification.success(t('messages.success.updated'))
      } else {
        throw data
      }
    } else {
      throw new Error(`HTTP ${response.status}`)
    }
  } catch (error) {
    notifyError(error)
  }
}

function convertWikiLinksToHtml (str) {
  str = str.replace(/\[(https?:\/\/[^\s\]]+)(?:\s([^\]]+))?\]/g, (match, url, label) => {
    label = label || url
    label = label.replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
    return `<a href="${url}" target="_blank">${label}</a>`
  })
  str = str.replace(/\[\[(.+?)\]\]/g, (match, inner) => {
    let [target, label] = inner.split('|')
    label = label || target

    label = label.replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

    target = target.trim()
    let url = target
    if (target.startsWith('Item:')) {
      target = target.replace(/^Item:/, '')
      url = $wikibase.getQItemUrl(target)
    }

    return `<a href="${url}" target="_blank">${label}</a>`
  })

  return str
}

function convertHtmlLinksToWiki (str) {
  return str.replace(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gi, (match, href, text) => {
    const cleanHref = href.trim()
    const cleanText = text.trim()

    const wikibasePrefix = config.wikibaseBaseUrl + '/wiki/'
    const isInternal = cleanHref.startsWith(wikibasePrefix)

    if (isInternal) {
      const internalTarget = cleanHref.slice(wikibasePrefix.length)
      if (internalTarget === cleanText) {
        return `[[${internalTarget}]]`
      } else {
        return `[[${internalTarget}|${cleanText}]]`
      }
    } else {
      if (cleanHref === cleanText) {
        return `[${cleanHref}]`
      } else {
        return `[${cleanHref} ${cleanText}]`
      }
    }
  })
}
</script>

<style scoped>
.notes__text {
  overflow-wrap: anywhere;
}
</style>
