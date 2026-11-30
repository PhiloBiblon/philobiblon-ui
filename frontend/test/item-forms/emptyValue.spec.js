import { describe, expect, it } from 'vitest'
import { isBlankMonolingual, isEmptyValue } from '~/service/item-forms/emptyValue.js'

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
