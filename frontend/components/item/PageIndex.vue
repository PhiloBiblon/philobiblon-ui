<template>
  <nav ref="nav" class="item-index" :aria-label="t('item.on_this_page')">
    <p class="item-index__title">{{ t('item.on_this_page') }}</p>
    <ul class="item-index__list">
      <li v-for="section in sections" :key="section.id" :class="{ 'item-index__group': section.isGroup }">
        <a
          :href="`#${section.id}`"
          class="item-index__link"
          :aria-current="section.id === currentId ? 'location' : undefined"
          @click.prevent="goTo(section.id)"
        >
          {{ section.label }}<span v-if="section.count > 1" class="item-index__count">{{ section.count }}</span>
        </a>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  // { id, label, count, isGroup }: the ids of the sections on the page, in order
  sections: { type: Array, required: true }
})

const { t } = useI18n()

// A section is the current one from the moment it goes under the site header.
const TOP_OFFSET = 100

const nav = ref(null)
const currentId = ref(null)
let frame = null

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  cancelAnimationFrame(frame)
})

function onScroll () {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(updateCurrent)
}

function updateCurrent () {
  let current = null
  for (const { id } of props.sections) {
    const top = document.getElementById(id)?.getBoundingClientRect().top
    if (top === undefined) continue
    if (top > TOP_OFFSET) break
    current = id
  }
  if (current !== currentId.value) {
    currentId.value = current
    nextTick(showCurrentLink)
  }
}

// The index of a long record scrolls on its own: follow the reading. Not scrollIntoView, which
// would also move the page.
function showCurrentLink () {
  const link = nav.value?.querySelector('[aria-current]')
  if (!link || nav.value.scrollHeight <= nav.value.clientHeight) return
  nav.value.scrollTop = link.offsetTop - nav.value.clientHeight / 2
}

function goTo (id) {
  const section = document.getElementById(id)
  if (!section) return
  section.scrollIntoView()
  // Keyboard users go on from the section, not from the index.
  section.focus({ preventScroll: true })
}
</script>

<style scoped>
.item-index__title {
  margin-bottom: 6px;
  font-weight: 600;
}

.item-index__list {
  padding: 0;
  list-style: none;
}

.item-index__link {
  display: block;
  padding: 3px 0 3px 12px;
  line-height: 1.35;
  color: var(--pb-ink-soft);
  text-decoration: none;
  overflow-wrap: anywhere;
  border-inline-start: 2px solid var(--pb-line);
}

.item-index__link:hover {
  color: var(--pb-rubric);
  text-decoration: underline;
}

.item-index__link[aria-current] {
  color: var(--pb-rubric);
  border-color: var(--pb-rubric);
}

.item-index__group {
  margin-top: 12px;
  font-weight: 600;
}

.item-index__count {
  margin-inline-start: 8px;
  font-size: .875rem;
  font-weight: 400;
  color: var(--pb-ink-soft);
}
</style>
