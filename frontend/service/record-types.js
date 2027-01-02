// The PhiloBiblon record types, in the order the menus list them. Names and descriptions
// are in the locale files, under menu.item.search.item.<id>.
export const RECORD_TYPES = [
  { id: 'texid', icon: 'mdi-script-text-outline' },
  { id: 'libid', icon: 'mdi-bookshelf' },
  { id: 'insid', icon: 'mdi-bank-outline' },
  { id: 'bioid', icon: 'mdi-account-outline' },
  { id: 'bibid', icon: 'mdi-format-quote-close' },
  { id: 'manid', icon: 'mdi-book-open-page-variant-outline' },
  { id: 'geoid', icon: 'mdi-map-marker-outline' },
  { id: 'subid', icon: 'mdi-tag-outline' },
  { id: 'copid', icon: 'mdi-book-multiple-outline' },
  { id: 'cnum', icon: 'mdi-file-document-outline' }
]

export function getRecordTypeIcon (id) {
  return RECORD_TYPES.find(type => type.id === id)?.icon ?? 'mdi-file-outline'
}
