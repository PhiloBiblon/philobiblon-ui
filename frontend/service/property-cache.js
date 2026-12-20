// Session-long cache of property entities (P…), shared by every caller of the Wikibase service.
//
// Properties rarely change, so each one is fetched at most once per browser session:
// requests already in flight are shared, and ids requested in the same tick are batched
// into `wbgetentities` requests of at most CHUNK_SIZE ids (the API limit).
//
// Pure module: `fetchEntities(ids)` must return a promise of `{ [id]: entity }`.

export const CHUNK_SIZE = 50

export function createPropertyCache (fetchEntities) {
  // id -> promise of the entity, for the whole session
  const entries = new Map()
  // id -> { resolve, reject } of ids waiting for the next flush
  let pending = new Map()

  function flush () {
    const batch = pending
    pending = new Map()
    const ids = [...batch.keys()]
    for (let start = 0; start < ids.length; start += CHUNK_SIZE) {
      const chunk = ids.slice(start, start + CHUNK_SIZE)
      Promise.resolve()
        .then(() => fetchEntities(chunk))
        .then(
          (entities) => {
            for (const id of chunk) {
              const entity = entities?.[id]
              if (entity) {
                batch.get(id).resolve(entity)
              } else {
                // Never cache an absent entity: forget it so a later call retries
                entries.delete(id)
                batch.get(id).reject(new Error(`Entity ${id} missing from response`))
              }
            }
          },
          (error) => {
            for (const id of chunk) {
              // Forget the failed ids so a later call retries them
              entries.delete(id)
              batch.get(id).reject(error)
            }
          }
        )
    }
  }

  function load (ids) {
    for (const id of ids) {
      if (entries.has(id)) { continue }
      if (pending.size === 0) {
        queueMicrotask(flush)
      }
      const promise = new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject })
      })
      // Avoid unhandled rejections for ids nobody awaits
      promise.catch(() => {})
      entries.set(id, promise)
    }
  }

  async function getMany (ids) {
    const unique = [...new Set(ids)]
    load(unique)
    const values = await Promise.all(unique.map(id => entries.get(id)))
    return Object.fromEntries(unique.map((id, index) => [id, values[index]]))
  }

  function get (id) {
    load([id])
    return entries.get(id)
  }

  async function prefetch (ids) {
    try {
      await getMany(ids)
    } catch (error) {
      console.warn('Property prefetch failed', error)
    }
  }

  return { get, getMany, prefetch }
}
