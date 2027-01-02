import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const provided = {}
vi.mock('vue', async () => {
  const actual = await vi.importActual('vue')
  return { ...actual, provide: (k, v) => { provided.value = v }, inject: (k, d, f) => (f ? d() : d) }
})

const { provideItemEditing, useItemEditing } = await import('../composables/useItemEditing.js')
const { useAuthStore } = await import('../stores/auth')

function stubStorage (impl) {
  vi.stubGlobal('localStorage', impl)
}

function memoryStorage (initial = {}) {
  const data = { ...initial }
  return {
    getItem: k => data[k] ?? null,
    setItem: (k, v) => { data[k] = v },
    data
  }
}

describe('useItemEditing', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('edits by default when logged in', () => {
    stubStorage(memoryStorage())
    useAuthStore().$patch({ isLogged: true })
    const { mode, isEditing } = provideItemEditing()
    expect(mode.value).toBe('edit')
    expect(isEditing.value).toBe(true)
  })

  it('keeps the read choice in localStorage', () => {
    const storage = memoryStorage()
    stubStorage(storage)
    useAuthStore().$patch({ isLogged: true })
    const { setMode, isEditing } = provideItemEditing()
    setMode('read')
    expect(storage.data.philobiblon_item_mode).toBe('read')
    expect(isEditing.value).toBe(false)
    expect(provideItemEditing().mode.value).toBe('read')
  })

  it('falls back to edit when storage is blocked', () => {
    const blocked = () => { throw new Error('blocked') }
    stubStorage({ getItem: blocked, setItem: blocked })
    useAuthStore().$patch({ isLogged: true })
    const { mode, setMode } = provideItemEditing()
    expect(mode.value).toBe('edit')
    expect(() => setMode('read')).not.toThrow()
  })

  it('never edits without a session', () => {
    stubStorage(memoryStorage())
    useAuthStore().$patch({ isLogged: false })
    expect(provideItemEditing().isEditing.value).toBe(false)
    expect(useItemEditing().value).toBe(false)
  })
})
