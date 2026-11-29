import { describe, expect, it } from 'vitest'
import { filterQuery, globalSearchQuery } from '../service/query.templates.js'
import createTexidForm from '../service/search-forms/texid.js'

// The backend cache loads a query in parts when it declares a top-level VALUES ?part
// block (see docs/backend/caching.md, "Partitioned loads").
describe('partitioned cache query templates', () => {
  it('splits the global search by table', () => {
    const query = globalSearchQuery('')
    expect(query).toContain(
      'VALUES ?part { " bibid " " bioid " " geoid " " insid " " libid " " manid " " subid " " texid " }'
    )
    expect(query).toContain('FILTER (CONTAINS(?pbid, ?part))')
    expect(query).not.toMatch(/REGEX/i)
    expect(query).not.toMatch(/SELECT[^\n]*\?part/)
  })

  it('splits the texid simple search by database', () => {
    const template = createTexidForm().input.simple_search.autocomplete.query
    const query = filterQuery(template, 'texid', '')
    expect(query).toContain('VALUES ?part { "BETA " "BITECA " "BITAGAP " }')
    expect(query).toContain('FILTER(STRSTARTS(?pbid, ?part)) .')
    expect(query).toContain("FILTER regex(?pbid, '(.*) texid ') .")
    expect(query).not.toMatch(/SELECT[^\n]*\?part/)
  })
})
