import { describe, expect, it } from 'vitest'
import { isBlankMonolingual, isCompleteValue, isEmptyValue } from '~/service/item-forms/emptyValue.js'

describe('isBlankMonolingual', () => {
  it('is true for a monolingual value with a language and no text', () => {
    expect(isBlankMonolingual({ text: '', language: 'es' })).toBe(true)
    expect(isBlankMonolingual({ text: '   ', language: 'es' })).toBe(true)
    expect(isBlankMonolingual({ text: null, language: 'es' })).toBe(true)
    expect(isBlankMonolingual({ text: undefined, language: 'es' })).toBe(true)
  })

  it('is false for a monolingual value with text', () => {
    expect(isBlankMonolingual({ text: 'Hola', language: 'es' })).toBe(false)
  })

  it('is false for anything that is not a monolingual value', () => {
    expect(isBlankMonolingual(null)).toBe(false)
    expect(isBlankMonolingual('')).toBe(false)
    expect(isBlankMonolingual({ id: 'Q1' })).toBe(false)
    expect(isBlankMonolingual({ time: '+2020-00-00T00:00:00Z' })).toBe(false)
  })
})

describe('isEmptyValue', () => {
  it.each([null, undefined, '', 'null', { text: '', language: 'es' }])('treats %j as empty', (value) => {
    expect(isEmptyValue(value)).toBe(true)
  })

  it.each([0, false, 'x', 'Q1', { id: 'Q1' }, { text: 'Hola', language: 'es' }, { time: '+2020-00-00T00:00:00Z' }])(
    'treats %j as a value', (value) => {
      expect(isEmptyValue(value)).toBe(false)
    })
})

describe('isCompleteValue', () => {
  const time = { time: '+2020-00-00T00:00:00Z', timezone: 0, before: 0, after: 0, precision: 9, calendarmodel: 'http://www.wikidata.org/entity/Q1985727' }
  const quantity = { amount: '+1', unit: '1' }

  it.each([
    { id: 'Q1', label: 'x', pbid: null },
    { id: 'Q1', label: 'x', pbid: 'BETA bioid 1' },
    { id: 'Q1', repository: '' },
    { id: 'Q1' },
    'x',
    time,
    quantity,
    { text: 'Hola', language: 'es' }
  ])('treats %j as complete', (value) => {
    expect(isCompleteValue(value)).toBe(true)
  })

  it.each([
    null,
    undefined,
    '',
    '   ',
    { id: null, label: 'x' },
    { id: '' },
    { ...time, time: null },
    { ...quantity, unit: null },
    { text: '  ', language: 'es' },
    { text: 'Hola', language: '' },
    { text: 'Hola', language: null }
  ])('treats %j as not complete', (value) => {
    expect(isCompleteValue(value)).toBe(false)
  })
})
