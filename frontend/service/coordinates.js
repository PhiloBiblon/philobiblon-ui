// Pure helpers for Wikibase globe-coordinate values
// ({ latitude, longitude, precision, globe, altitude? }).

export const EARTH_GLOBE = 'http://www.wikidata.org/entity/Q2'

const MAX_VIEW_DECIMALS = 6
const MAX_PARSED_DECIMALS = 8
const NUMBER = '([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+))'
const COORDINATES_REGEX = new RegExp(`^\\s*${NUMBER}\\s*,\\s*${NUMBER}\\s*$`)

function hasCoordinates (value) {
  return !!value && Number.isFinite(value.latitude) && Number.isFinite(value.longitude)
}

// Decimals that a precision (in degrees) represents: 1e-6 → 6, 1/3600 → 4, 1 → 0.
function decimalsForPrecision (precision) {
  if (!Number.isFinite(precision) || precision <= 0) {
    return MAX_VIEW_DECIMALS
  }
  const decimals = Math.ceil(-Math.log10(precision) - 1e-9)
  return Math.min(MAX_VIEW_DECIMALS, Math.max(0, decimals))
}

function fixed (number, decimals) {
  const text = number.toFixed(decimals)
  // Avoid "-0.000" for tiny negative numbers rounded to zero.
  return Number(text) === 0 ? text.replace('-', '') : text
}

// Full stored number without exponent notation (1e-7 → "0.0000001").
function plain (number) {
  const text = String(number)
  if (!/e/i.test(text)) {
    return text
  }
  return fixed(number, 20).replace(/\.?0+$/, '')
}

function isEarth (globe) {
  return !globe || globe.replace(/^https:/, 'http:') === EARTH_GLOBE
}

export function formatCoordinates (value) {
  if (!hasCoordinates(value)) {
    return ''
  }
  const decimals = decimalsForPrecision(value.precision)
  return `${fixed(value.latitude, decimals)}, ${fixed(value.longitude, decimals)}`
}

export function coordinatesToText (value) {
  if (!hasCoordinates(value)) {
    return ''
  }
  return `${plain(value.latitude)}, ${plain(value.longitude)}`
}

export function parseCoordinates (text, globe) {
  if (typeof text !== 'string') {
    return null
  }
  const match = COORDINATES_REGEX.exec(text)
  if (!match) {
    return null
  }
  const latitude = Number(match[1])
  const longitude = Number(match[2])
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return null
  }
  const decimals = Math.min(MAX_PARSED_DECIMALS, Math.max(
    ...[match[1], match[2]].map(n => (n.split('.')[1] ?? '').length)
  ))
  return {
    latitude,
    longitude,
    precision: decimals === 0 ? 1 : Number(`1e-${decimals}`),
    globe: globe || EARTH_GLOBE
  }
}

export function getMapUrl (value) {
  if (!hasCoordinates(value) || !isEarth(value.globe)) {
    return null
  }
  const zoom = Number.isFinite(value.precision) && value.precision >= 0.1 ? 6 : 12
  const lat = plain(value.latitude)
  const lon = plain(value.longitude)
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=${zoom}/${lat}/${lon}`
}
