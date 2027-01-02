import { defineStore } from 'pinia'
import { ref } from 'vue'

// The bibliography and the record type of the item being shown, edited or created: the value
// fields need them to pick their options, and the menu to mark the type.
export const useCurrentRecordStore = defineStore('currentRecord', () => {
  const database = ref('')
  const table = ref('')

  function set (record) {
    database.value = record.database
    table.value = record.table
  }

  return { database, table, set }
})
