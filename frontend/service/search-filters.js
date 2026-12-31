// What an executed search asked for, to show it above its results.

function getText (value) {
  // Autocompletes hold the chosen option ({ label, … }), text fields a plain string.
  const text = typeof value === 'object' ? value?.label : value
  return text?.trim() || null
}

/**
 * The filters with a value, in form order: { key, label, text } or, for dates,
 * { key, label, from, to }. Labels are i18n keys. The bibliography, its subgroup and the
 * all/any words switch are not listed: they apply to every search.
 */
export function getActiveFilters (form) {
  const filters = []
  for (const [key, input] of Object.entries(form?.input ?? {})) {
    if (!input.section) continue
    if (input.type === 'date') {
      const { begin, end } = input.value ?? {}
      if (begin || end) {
        filters.push({ key, label: input.label, from: begin || null, to: end || null })
      }
    } else {
      const text = getText(input.value)
      if (text) {
        filters.push({ key, label: input.label, text })
      }
    }
  }
  return filters
}

export function getEmptyValue (input) {
  if (input.type === 'date') return {}
  return input.type === 'autocomplete' ? null : ''
}
