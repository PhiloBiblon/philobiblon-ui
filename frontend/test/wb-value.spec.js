import { describe, expect, it } from 'vitest'
import { WikibaseService } from '../service/wikibase.service.js'

const service = {
  getEntity: async () => ({ labels: { en: { value: 'instance of' } } }),
  getValueByLang: WikibaseService.prototype.getValueByLang,
  getPropertyUrl: id => `https://example.org/${id}`
}
const getWbValue = (...args) => WikibaseService.prototype.getWbValue.call(service, ...args)

describe('getWbValue', () => {
  it('shows a wikibase-property value by its label, linked', async () => {
    expect(await getWbValue('P1', 'wikibase-property', { id: 'P31' }, 'en'))
      .toEqual({ value: 'instance of', url: 'https://example.org/P31', type: 'property' })
  })

  it('falls back to the property id without a label', async () => {
    service.getEntity = async () => ({ labels: {} })
    const result = await getWbValue('P1', 'wikibase-property', { id: 'P31' }, 'en')
    expect(result.value).toBe('P31')
  })

  it('falls back to the property id when the property is missing', async () => {
    service.getEntity = async () => ({ id: 'P31', missing: '' })
    const result = await getWbValue('P1', 'wikibase-property', { id: 'P31' }, 'en')
    expect(result.value).toBe('P31')
  })

  it('links a geo-shape value to Commons', async () => {
    expect(await getWbValue('P1', 'geo-shape', 'Data:Some shape.map', 'en')).toEqual({
      value: 'Data:Some shape.map',
      url: 'https://commons.wikimedia.org/wiki/Data%3ASome_shape.map',
      type: 'geo-shape'
    })
  })
})
