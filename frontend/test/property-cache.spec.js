import { describe, expect, it, vi } from 'vitest'
import { createPropertyCache } from '../service/property-cache.js'

function fakeFetcher ({ failOnce = false } = {}) {
  const calls = []
  let failed = false
  const fetchEntities = async (ids) => {
    calls.push([...ids])
    if (failOnce && !failed) {
      failed = true
      throw new Error('boom')
    }
    return Object.fromEntries(ids.map(id => [id, { id, datatype: 'string' }]))
  }
  return { calls, fetchEntities }
}

const ids = n => Array.from({ length: n }, (_, i) => `P${i + 1}`)

describe('createPropertyCache', () => {
  it('splits distinct ids into chunks of at most 50', async () => {
    const { calls, fetchEntities } = fakeFetcher()
    const cache = createPropertyCache(fetchEntities)
    const result = await cache.getMany(ids(120))
    expect(calls).toHaveLength(3)
    calls.forEach(call => expect(call.length).toBeLessThanOrEqual(50))
    expect(Object.keys(result)).toHaveLength(120)
    ids(120).forEach(id => expect(result[id]).toEqual({ id, datatype: 'string' }))
  })

  it('shares one request between concurrent callers', async () => {
    const { calls, fetchEntities } = fakeFetcher()
    const cache = createPropertyCache(fetchEntities)
    const results = await Promise.all([
      ...Array.from({ length: 5 }, () => cache.get('P2')),
      cache.getMany(['P2', 'P3'])
    ])
    expect(calls).toEqual([['P2', 'P3']])
    expect(results[0]).toEqual({ id: 'P2', datatype: 'string' })
    expect(results[5].P3).toEqual({ id: 'P3', datatype: 'string' })
  })

  it('shares a request already in flight with later callers', async () => {
    const { calls, fetchEntities } = fakeFetcher()
    const cache = createPropertyCache(fetchEntities)
    const first = cache.get('P2')
    await Promise.resolve()
    const second = cache.get('P2')
    expect(await second).toBe(await first)
    expect(calls).toEqual([['P2']])
  })

  it('does not refetch an id already resolved', async () => {
    const { calls, fetchEntities } = fakeFetcher()
    const cache = createPropertyCache(fetchEntities)
    await cache.get('P5')
    await cache.get('P5')
    await cache.getMany(['P5'])
    expect(calls).toHaveLength(1)
  })

  it('requests duplicated ids once', async () => {
    const { calls, fetchEntities } = fakeFetcher()
    const cache = createPropertyCache(fetchEntities)
    await cache.getMany(['P1', 'P1', 'P2', 'P1'])
    expect(calls).toEqual([['P1', 'P2']])
  })

  it('rejects a failed chunk, retries it later and keeps prefetch non-fatal', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { calls, fetchEntities } = fakeFetcher({ failOnce: true })
    const cache = createPropertyCache(fetchEntities)
    await expect(cache.prefetch(['P1', 'P2'])).resolves.toBeUndefined()
    expect(warn).toHaveBeenCalled()
    await expect(cache.get('P1')).resolves.toEqual({ id: 'P1', datatype: 'string' })
    expect(calls).toEqual([['P1', 'P2'], ['P1']])
    warn.mockRestore()
  })

  it('rejects get and getMany for the ids of a failed chunk', async () => {
    const { fetchEntities } = fakeFetcher({ failOnce: true })
    const cache = createPropertyCache(fetchEntities)
    const single = cache.get('P1')
    const many = cache.getMany(['P1'])
    await expect(single).rejects.toThrow('boom')
    await expect(many).rejects.toThrow('boom')
  })

  it('does not cache an id absent from a successful response', async () => {
    const fetchEntities = vi.fn()
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ P1: { id: 'P1' } })
    const cache = createPropertyCache(fetchEntities)
    await expect(cache.get('P1')).rejects.toThrow('missing')
    await expect(cache.get('P1')).resolves.toEqual({ id: 'P1' })
    expect(fetchEntities).toHaveBeenCalledTimes(2)
  })
})
