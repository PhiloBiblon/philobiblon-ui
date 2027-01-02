import { describe, expect, it } from 'vitest'
import { getActiveFilters, getEmptyValue } from '~/service/search-filters'
import createTexidForm from '~/service/search-forms/texid'

describe('getActiveFilters', () => {
  it('lists nothing for an untouched form', () => {
    expect(getActiveFilters(createTexidForm())).toEqual([])
  })

  it('lists text, autocomplete and date filters in form order', () => {
    const form = createTexidForm()
    form.input.date_composition.value = { begin: '1400', end: '1450' }
    form.input.q_number.value = 'Q123'
    form.input.author.value = { label: 'Francesc Eiximenis', target_item: 'Q1' }

    expect(getActiveFilters(form)).toEqual([
      { key: 'q_number', label: form.input.q_number.label, text: 'Q123' },
      { key: 'author', label: form.input.author.label, text: 'Francesc Eiximenis' },
      { key: 'date_composition', label: form.input.date_composition.label, from: '1400', to: '1450' }
    ])
  })

  it('keeps a date with only one end', () => {
    const form = createTexidForm()
    form.input.date_composition.value = { begin: null, end: '1450' }
    expect(getActiveFilters(form)).toEqual([
      { key: 'date_composition', label: form.input.date_composition.label, from: null, to: '1450' }
    ])
  })

  // A search empties the unused autocompletes to '' and a cleared date field emits null.
  it('ignores cleared fields', () => {
    const form = createTexidForm()
    form.input.author.value = ''
    form.input.title.value = null
    form.input.q_number.value = '  '
    form.input.date_composition.value = { begin: null, end: null }
    expect(getActiveFilters(form)).toEqual([])
  })

  it('does not list the bibliography nor the all/any words switch', () => {
    const form = createTexidForm()
    form.input.group.value = 'BITECA'
    form.input.search_type.value = false
    expect(getActiveFilters(form)).toEqual([])
  })
})

describe('getEmptyValue', () => {
  it('matches what each field type expects when cleared', () => {
    expect(getEmptyValue({ type: 'date' })).toEqual({})
    expect(getEmptyValue({ type: 'autocomplete' })).toBeNull()
    expect(getEmptyValue({ type: 'text' })).toBe('')
  })
})
