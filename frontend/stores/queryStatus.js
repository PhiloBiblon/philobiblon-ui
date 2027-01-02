import { defineStore } from 'pinia'
import { ref } from 'vue'

export const RESULTS_PER_PAGE = 50

// FactGrid can take a minute to answer, and the search can be changed, dropped or left meanwhile:
// only the answers to the last run of each query count. Shared by every search page, since a page
// that was left can still get an answer.
export const lastRun = { count: 0, items: 0 }

export const useQueryStatusStore = defineStore('queryStatus', () => {
  const currentTable = ref(null)
  const showResults = ref(false)
  const currentPage = ref(1)
  const sortBy = ref('name')
  const isSortDescending = ref(false)
  const form = ref(null)
  // Q items of the results page on screen, so that an item page can step through them, and
  // the one opened last, so that the list can be resumed there.
  const resultItems = ref([])
  const totalResults = ref(0)
  const lastItem = ref(null)

  function setShowResults (value) {
    showResults.value = value
  }

  function setPage (page) {
    currentPage.value = page
  }

  function setSortBy (value) {
    sortBy.value = value
  }

  function setSortDescending (value) {
    isSortDescending.value = value
  }

  function setForm (value) {
    form.value = value
  }

  function setResultItems (items) {
    resultItems.value = items
  }

  function setTotalResults (total) {
    totalResults.value = total
  }

  function setLastItem (item) {
    lastItem.value = item
  }

  function resetStatus (table) {
    lastRun.count++
    lastRun.items++
    currentTable.value = table
    showResults.value = false
    currentPage.value = 1
    sortBy.value = 'name'
    isSortDescending.value = false
    form.value = null
    resultItems.value = []
    totalResults.value = 0
    lastItem.value = null
  }

  return {
    currentTable,
    showResults,
    currentPage,
    sortBy,
    isSortDescending,
    form,
    resultItems,
    totalResults,
    lastItem,
    setShowResults,
    setPage,
    setSortBy,
    setSortDescending,
    setForm,
    setResultItems,
    setTotalResults,
    setLastItem,
    resetStatus
  }
})
