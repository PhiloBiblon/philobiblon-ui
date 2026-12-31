import { describe, expect, it } from 'vitest'
import { isTabular } from '~/service/statement-layout'

const value = (...qualifierIds) => ({
  qualifiers: Object.fromEntries(qualifierIds.map(id => [id, [{}]]))
})

describe('isTabular', () => {
  it('uses a table for several values with the same qualifiers', () => {
    expect(isTabular([value('P1', 'P2'), value('P1', 'P2')], ['P1', 'P2'])).toBe(true)
  })

  it('lists a single value', () => {
    expect(isTabular([value('P1', 'P2')], ['P1', 'P2'])).toBe(false)
  })

  it('lists values without qualifiers', () => {
    expect(isTabular([value(), {}], [])).toBe(false)
  })

  it('lists values with too many qualifiers for a column each', () => {
    const ids = ['P1', 'P2', 'P3', 'P4']
    expect(isTabular([value(...ids), value(...ids)], ids)).toBe(false)
  })

  it('lists values that would leave most cells empty', () => {
    const ids = ['P1', 'P2']
    expect(isTabular([value('P1', 'P2'), value()], ids)).toBe(false)
  })

  it('ignores qualifiers left without values after deleting them', () => {
    const emptied = { qualifiers: { P1: [] } }
    expect(isTabular([emptied, emptied, value('P1')], ['P1'])).toBe(false)
  })
})
