import { describe, expect, it } from 'vitest'
import {
  EARTH_GLOBE,
  coordinatesToText,
  formatCoordinates,
  getMapUrl,
  parseCoordinates
} from '../service/coordinates.js'

const frankfurt = { latitude: 50.1105555556, longitude: 8.6844444444, precision: 1e-6, globe: EARTH_GLOBE }

describe('formatCoordinates', () => {
  it('uses the decimals implied by the precision', () => {
    expect(formatCoordinates(frankfurt)).toBe('50.110556, 8.684444')
    expect(formatCoordinates({ ...frankfurt, precision: 1 / 3600 })).toBe('50.1106, 8.6844')
    expect(formatCoordinates({ ...frankfurt, precision: 1 })).toBe('50, 9')
    expect(formatCoordinates({ ...frankfurt, precision: 0.1 })).toBe('50.1, 8.7')
  })

  it('caps the decimals at 6 and uses 6 when precision is missing', () => {
    expect(formatCoordinates({ ...frankfurt, precision: 1e-9 })).toBe('50.110556, 8.684444')
    expect(formatCoordinates({ ...frankfurt, precision: null })).toBe('50.110556, 8.684444')
    expect(formatCoordinates({ latitude: 1, longitude: 2 })).toBe('1.000000, 2.000000')
  })

  it('handles negative and zero values', () => {
    expect(formatCoordinates({ latitude: -33.8688, longitude: -151.2093, precision: 1e-4 }))
      .toBe('-33.8688, -151.2093')
    expect(formatCoordinates({ latitude: 0, longitude: -0.0000001, precision: 1e-4 })).toBe('0.0000, 0.0000')
  })

  it('returns an empty string without a value', () => {
    expect(formatCoordinates(null)).toBe('')
    expect(formatCoordinates({})).toBe('')
  })
})

describe('coordinatesToText', () => {
  it('keeps the full stored numbers', () => {
    expect(coordinatesToText(frankfurt)).toBe('50.1105555556, 8.6844444444')
    expect(coordinatesToText({ latitude: 1e-7, longitude: -2 })).toBe('0.0000001, -2')
    expect(coordinatesToText(null)).toBe('')
  })

  it('round-trips through parseCoordinates', () => {
    const parsed = parseCoordinates(coordinatesToText(frankfurt))
    expect(parsed.latitude).toBe(frankfurt.latitude)
    expect(parsed.longitude).toBe(frankfurt.longitude)
  })
})

describe('parseCoordinates', () => {
  it('parses valid texts with optional spaces and signs', () => {
    expect(parseCoordinates('50.110556, 8.684444')).toEqual({
      latitude: 50.110556, longitude: 8.684444, precision: 1e-6, globe: EARTH_GLOBE
    })
    expect(parseCoordinates('  -33.86,+151.2  ')).toMatchObject({ latitude: -33.86, longitude: 151.2 })
    expect(parseCoordinates('0,0')).toMatchObject({ latitude: 0, longitude: 0, precision: 1 })
  })

  it('takes the precision from the most decimals typed, at most 8', () => {
    expect(parseCoordinates('41.4, 2.17').precision).toBe(0.01)
    expect(parseCoordinates('41, 2.123').precision).toBe(0.001)
    expect(parseCoordinates('41.1234567890, 2').precision).toBe(1e-8)
  })

  it('keeps the given globe and has no altitude', () => {
    const globe = 'http://www.wikidata.org/entity/Q405'
    const parsed = parseCoordinates('1, 2', globe)
    expect(parsed.globe).toBe(globe)
    expect(parsed).not.toHaveProperty('altitude')
  })

  it('accepts the range limits', () => {
    expect(parseCoordinates('90, 180')).not.toBeNull()
    expect(parseCoordinates('-90, -180')).not.toBeNull()
  })

  it('rejects malformed or out-of-range texts', () => {
    for (const text of ['', '50', '50,', 'a, b', '50.1 8.6', '50,1, 8,6', '90.0001, 0', '0, -180.5', '1, 2, 3', null, undefined]) {
      expect(parseCoordinates(text)).toBeNull()
    }
  })
})

describe('getMapUrl', () => {
  it('builds an OpenStreetMap link with zoom 12', () => {
    expect(getMapUrl({ latitude: 50.110556, longitude: 8.684444, precision: 1e-6, globe: EARTH_GLOBE }))
      .toBe('https://www.openstreetmap.org/?mlat=50.110556&mlon=8.684444#map=12/50.110556/8.684444')
  })

  it('zooms out to 6 for coarse precisions', () => {
    expect(getMapUrl({ latitude: 41, longitude: 2, precision: 0.1 })).toContain('#map=6/')
    expect(getMapUrl({ latitude: 41, longitude: 2, precision: 1 })).toContain('#map=6/')
    expect(getMapUrl({ latitude: 41, longitude: 2, precision: 0.01 })).toContain('#map=12/')
  })

  it('returns null without a value or for a non-Earth globe', () => {
    expect(getMapUrl(null)).toBeNull()
    expect(getMapUrl({ latitude: 1, longitude: 2, globe: 'http://www.wikidata.org/entity/Q405' })).toBeNull()
  })
})
