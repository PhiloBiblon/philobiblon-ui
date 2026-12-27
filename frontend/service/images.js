// Pure helpers for image values: Wikimedia Commons files (commonsMedia) and image URLs.

export const IMAGE_MAX_WIDTH = 300
export const IMAGE_MAX_HEIGHT = 400

// Commons itself: a Wikipedia would answer with its own local file when it has one of the same name.
const IMAGE_INFO_ENDPOINT = 'https://commons.wikimedia.org/w/api.php'
const COMMONS_FILE_PAGE = 'https://commons.wikimedia.org/wiki/File:'

// imageinfo request for a file, with a thumbnail scaled to fit IMAGE_MAX_WIDTH × IMAGE_MAX_HEIGHT.
export function getImageInfoUrl (fileName) {
  return `${IMAGE_INFO_ENDPOINT}?action=query&titles=File:${encodeURIComponent(fileName)}` +
    '&prop=imageinfo&iiprop=url%7Csize%7Cmime' +
    `&iiurlwidth=${IMAGE_MAX_WIDTH}&iiurlheight=${IMAGE_MAX_HEIGHT}` +
    '&format=json&origin=*'
}

export function getCommonsFilePageUrl (fileName) {
  return COMMONS_FILE_PAGE + encodeURIComponent(fileName.replace(/ /g, '_'))
}

// Image value from an imageinfo response. The file page id is positive for existing files and -1
// for missing ones, so the first page is taken whatever its id.
export function parseImageInfo (data, fileName) {
  const pages = data?.query?.pages
  const page = pages ? Object.values(pages)[0] : null
  const imageinfo = page?.imageinfo?.[0]
  if (!imageinfo) {
    return { type: 'image', fileName, descriptionurl: getCommonsFilePageUrl(fileName) }
  }
  return {
    type: 'image',
    fileName,
    url: imageinfo.url,
    descriptionurl: imageinfo.descriptionurl,
    thumbUrl: imageinfo.thumburl,
    thumbUrl2x: imageinfo.responsiveUrls?.['2'],
    width: imageinfo.width,
    height: imageinfo.height,
    size: imageinfo.size,
    mime: imageinfo.mime
  }
}

function isBrowserImage (mime) {
  return typeof mime === 'string' && mime.startsWith('image/') && mime !== 'image/tiff'
}

// Where clicking the image goes: the original when browsers can display it, otherwise its page.
export function getImageLink (info) {
  return isBrowserImage(info?.mime) && info.url ? info.url : info?.descriptionurl
}

const SIZE_UNITS = ['B', 'kB', 'MB']

export function formatFileSize (bytes, locale) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return ''
  }
  let value = bytes
  let unit = 0
  while (value >= 1000 && unit < SIZE_UNITS.length - 1) {
    value /= 1000
    unit++
  }
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: unit === 0 ? 0 : 1 }).format(value)
  return `${number} ${SIZE_UNITS[unit]}`
}

// "1138 × 1609 px · 2.8 MB", omitting the parts that are missing.
export function formatImageMetadata ({ width, height, size, mime } = {}, locale) {
  const parts = []
  const showDimensions = !mime || mime.startsWith('image/')
  if (showDimensions && width > 0 && height > 0) {
    parts.push(`${width} × ${height} px`)
  }
  const fileSize = formatFileSize(size, locale)
  if (fileSize) {
    parts.push(fileSize)
  }
  return parts.join(' · ')
}
