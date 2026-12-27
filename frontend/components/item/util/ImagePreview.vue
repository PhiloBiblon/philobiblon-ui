<template>
  <figure class="image-preview">
    <a
      :href="href"
      target="_blank"
      rel="noopener"
      :title="t('common.open_original_image')"
    >
      <img
        class="image-preview__img"
        :src="src"
        :srcset="srcsetValue"
        :alt="alt"
        loading="lazy"
      >
    </a>
    <figcaption
      v-if="metadata || sourceUrl"
      class="image-preview__caption text-caption text-medium-emphasis"
    >
      <span v-if="metadata">{{ metadata }}</span>
      <span v-if="metadata && sourceUrl"> · </span>
      <a
        v-if="sourceUrl"
        :href="sourceUrl"
        target="_blank"
        rel="noopener"
      >Wikimedia Commons</a>
    </figcaption>
  </figure>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { IMAGE_MAX_HEIGHT, IMAGE_MAX_WIDTH } from '~/service/images'

const props = defineProps({
  src: { type: String, required: true },
  srcset: { type: String, default: '' },
  href: { type: String, default: '' },
  alt: { type: String, default: '' },
  metadata: { type: String, default: '' },
  sourceUrl: { type: String, default: '' }
})

const { t } = useI18n()

const srcsetValue = computed(() => props.srcset || undefined)
const maxWidth = `min(${IMAGE_MAX_WIDTH}px, 100%)`
const maxHeight = `${IMAGE_MAX_HEIGHT}px`
</script>

<style scoped>
.image-preview {
  margin: 8px 0;
}

.image-preview__img {
  display: block;
  width: auto;
  height: auto;
  max-width: v-bind(maxWidth);
  max-height: v-bind(maxHeight);
}

.image-preview__caption {
  margin-top: 4px;
}
</style>
