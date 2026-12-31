import { computed, inject, provide, ref } from 'vue'
import { useAuthStore } from '~/stores/auth'

const INJECTION_KEY = Symbol('item-editing')
const STORAGE_KEY = 'philobiblon_item_mode'

// Whether the parts of an item show fields to edit it instead of its values. Anywhere but in an
// item page (the create form) that only depends on having a session.
export function useItemEditing () {
  const authStore = useAuthStore()
  return inject(INJECTION_KEY, () => computed(() => authStore.isLogged), true)
}

// For the item page: a logged-in user edits by default, as always, but can switch to the reading
// view, whose links can be followed. The last choice is kept in localStorage.
export function provideItemEditing () {
  const authStore = useAuthStore()
  const mode = ref(loadMode())
  const isEditing = computed(() => authStore.isLogged && mode.value === 'edit')

  function setMode (newMode) {
    mode.value = newMode
    try {
      localStorage.setItem(STORAGE_KEY, newMode)
    } catch (e) {
      console.error('Could not save the item page mode', e)
    }
  }

  provide(INJECTION_KEY, isEditing)
  return { mode, setMode, isEditing }
}

// Storage can be blocked: the page then opens for editing.
function loadMode () {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'read' ? 'read' : 'edit'
  } catch (e) {
    console.error('Could not read the item page mode', e)
    return 'edit'
  }
}
