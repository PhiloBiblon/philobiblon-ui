import { describe, expect, it } from 'vitest'
import { exactIdFirst } from '../service/quick-search.js'

const result = (pbid, text = 'x') => ({ text, value: { pbid } })
const ids = results => results.map(item => item.value.pbid)

describe('exactIdFirst', () => {
  const results = [result('BETA manid 10012'), result('BETA manid 1001'), result('BITECA manid 1001')]

  it('puts the record with the whole id typed on top, and keeps the order of the rest', () => {
    expect(ids(exactIdFirst(results, 'BITECA manid 1001')))
      .toEqual(['BITECA manid 1001', 'BETA manid 10012', 'BETA manid 1001'])
  })

  it('ignores case and the spaces around the id', () => {
    expect(ids(exactIdFirst(results, '  beta MANID 1001 '))[0]).toBe('BETA manid 1001')
  })

  it('keeps the order when no id is the one typed', () => {
    expect(exactIdFirst(results, 'manid 1001')).toEqual(results)
  })

  it('accepts results without an id', () => {
    const withoutId = { text: 'x', value: {} }
    expect(exactIdFirst([withoutId, results[1]], 'BETA manid 1001')).toEqual([results[1], withoutId])
  })
})
