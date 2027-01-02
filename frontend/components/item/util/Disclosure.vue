<template>
  <div>
    <button type="button" class="disclosure" :aria-expanded="isOpen" @click="toggle">
      <v-icon :icon="isOpen ? 'mdi-chevron-down' : 'mdi-chevron-right'" size="18" aria-hidden="true" />
      {{ label }}
    </button>
    <!-- Loaded on the first opening, then only hidden: it may hold a form being filled -->
    <div v-if="wasOpened" v-show="isOpen" class="disclosure__content">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  label: { type: String, required: true }
})

const isOpen = ref(false)
const wasOpened = ref(false)

function toggle () {
  isOpen.value = !isOpen.value
  wasOpened.value = true
}
</script>

<style scoped>
.disclosure {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 28px;
  margin-inline-start: -3px;
  padding: 0 6px 0 0;
  color: var(--pb-ink-soft);
  background: none;
  border: 0;
}

.disclosure:hover {
  color: var(--pb-rubric);
}

.disclosure__content {
  margin-inline-start: 6px;
  padding: 4px 0 8px 16px;
  border-inline-start: 1px solid var(--pb-line);
}
</style>
