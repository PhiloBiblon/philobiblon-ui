import { describe, expect, it } from 'vitest'
import {
  countsByGroup,
  refTableConditions,
  relatedItemsCountsQuery,
  SUBJECT_PROPERTIES
} from '../service/query.templates.js'

const PBID = 'Q94434'

describe('relatedItemsCountsQuery', () => {
  it('counts a single group without a UNION between groups', () => {
    const query = relatedItemsCountsQuery(PBID, [
      { refTables: [{ refTable: 'manid', property: 'P47' }] }
    ])
    expect(query).toContain('BIND(0 AS ?group)')
    expect(query).toContain('GROUP BY ?group')
    expect(query).toContain('COUNT(DISTINCT ?item) AS ?total')
    expect(query).not.toContain('UNION')
    expect(query).not.toContain('?item_number')
    expect(query).not.toContain('?item_type')
  })

  it('tags each group with its index, in order', () => {
    const query = relatedItemsCountsQuery(PBID, [
      { refTables: [{ refTable: 'manid', property: 'P47' }] },
      { refTables: [{ refTable: 'bioid', property: 'P82', qualifier: 'P47' }] },
      { refTables: [{ refTable: 'libid', property: 'P47' }] }
    ])
    const binds = [...query.matchAll(/BIND\((\d+) AS \?group\)/g)].map(m => m[1])
    expect(binds).toEqual(['0', '1', '2'])
    expect(query.indexOf("'(.*) manid '")).toBeLessThan(query.indexOf('BIND(0 AS ?group)'))
    expect(query.indexOf("'(.*) bioid '")).toBeGreaterThan(query.indexOf('BIND(0 AS ?group)'))
    expect(query.indexOf("'(.*) bioid '")).toBeLessThan(query.indexOf('BIND(1 AS ?group)'))
    expect(query.indexOf("'(.*) libid '")).toBeGreaterThan(query.indexOf('BIND(1 AS ?group)'))
  })

  it('matches qualifiers on the statement', () => {
    const query = relatedItemsCountsQuery(PBID, [
      { refTables: [{ refTable: 'bioid', property: 'P165', qualifier: 'P47' }] }
    ])
    expect(query).toContain('?item p:P165 ?related_prop .')
    expect(query).toContain(`?related_prop pq:P47 wd:${PBID}`)
  })

  it('expands multi-property refTables into a VALUES block', () => {
    const query = relatedItemsCountsQuery(PBID, [
      { refTables: [{ refTable: 'bibid', property: SUBJECT_PROPERTIES }] }
    ])
    expect(query).toContain(`VALUES ?ref_prop { ${SUBJECT_PROPERTIES.map(p => `wdt:${p}`).join(' ')} }`)
    expect(query).toContain(`?item ?ref_prop wd:${PBID} .`)
  })
})

describe('refTableConditions', () => {
  it('keeps the output it had in query.service.js', () => {
    const conditions = refTableConditions(PBID, [
      { refTable: 'manid', property: 'P47' },
      { refTable: 'insid', property: 'P297', qualifier: 'P47' }
    ])
    expect(conditions).toBe(
      `{
          
          ?item wdt:P476 ?item_pbid .
          FILTER regex(?item_pbid, '(.*) manid ') .
          ?item wdt:P47 wd:Q94434 .
        } UNION {
          
          ?item wdt:P476 ?item_pbid .
          FILTER regex(?item_pbid, '(.*) insid ') .
          ?item p:P297 ?related_prop .
          ?related_prop pq:P47 wd:Q94434 .
        }`
    )
  })
})

describe('countsByGroup', () => {
  it('fills missing groups with 0', () => {
    expect(countsByGroup([{ group: 1, total: 5 }], 3)).toEqual([0, 5, 0])
    expect(countsByGroup([], 2)).toEqual([0, 0])
  })

  it('accepts numeric and string values', () => {
    expect(countsByGroup([{ group: '0', total: '26' }, { group: 2, total: 260 }], 3)).toEqual([26, 0, 260])
  })

  it('ignores out-of-range groups and unparsable totals', () => {
    expect(countsByGroup([
      { group: 5, total: 1 },
      { group: -1, total: 1 },
      { group: 'x', total: 1 },
      { group: 0, total: 'n/a' }
    ], 2)).toEqual([0, 0])
  })
})
