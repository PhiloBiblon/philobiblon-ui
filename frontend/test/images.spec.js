import { describe, expect, it } from 'vitest'
import {
  formatFileSize,
  formatImageMetadata,
  getImageInfoUrl,
  getImageLink,
  parseImageInfo
} from '../service/images.js'

const imageinfo = {
  url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Goettingen_von_Suedwest.png',
  descriptionurl: 'https://commons.wikimedia.org/wiki/File:Goettingen_von_Suedwest.png',
  thumburl: 'https://upload.wikimedia.org/thumb/300px.png',
  responsiveUrls: { 1.5: 'https://upload.wikimedia.org/thumb/450px.png', 2: 'https://upload.wikimedia.org/thumb/600px.png' },
  width: 1138,
  height: 1609,
  size: 2812345,
  mime: 'image/png'
}

describe('getImageInfoUrl', () => {
  it('encodes the file name', () => {
    const url = getImageInfoUrl('A b&c $&.jpg')
    expect(url).toContain('titles=File:A%20b%26c%20%24%26.jpg&')
    expect(new URL(url).searchParams.get('titles')).toBe('File:A b&c $&.jpg')
  })

  it('asks Commons, not a Wikipedia that may have another file with the same name', () => {
    expect(new URL(getImageInfoUrl('x.jpg')).origin).toBe('https://commons.wikimedia.org')
  })

  it('requests a thumbnail of at most 300×400 and the size and mime', () => {
    const params = new URL(getImageInfoUrl('x.jpg')).searchParams
    expect(params.get('iiprop')).toBe('url|size|mime')
    expect(params.get('iiurlwidth')).toBe('300')
    expect(params.get('iiurlheight')).toBe('400')
  })
})

describe('parseImageInfo', () => {
  it('reads the page with id -1', () => {
    const info = parseImageInfo({ query: { pages: { '-1': { imageinfo: [imageinfo] } } } }, 'Goettingen von Suedwest.png')
    expect(info).toEqual({
      type: 'image',
      fileName: 'Goettingen von Suedwest.png',
      url: imageinfo.url,
      descriptionurl: imageinfo.descriptionurl,
      thumbUrl: imageinfo.thumburl,
      thumbUrl2x: 'https://upload.wikimedia.org/thumb/600px.png',
      width: 1138,
      height: 1609,
      size: 2812345,
      mime: 'image/png'
    })
  })

  it('reads a page with a positive id', () => {
    const info = parseImageInfo({ query: { pages: { 12345: { imageinfo: [imageinfo] } } } }, 'x.png')
    expect(info.thumbUrl).toBe(imageinfo.thumburl)
  })

  it('works without responsiveUrls', () => {
    const { responsiveUrls: _responsiveUrls, ...rest } = imageinfo
    const info = parseImageInfo({ query: { pages: { '-1': { imageinfo: [rest] } } } }, 'x.png')
    expect(info.thumbUrl2x).toBeUndefined()
    expect(info.thumbUrl).toBe(imageinfo.thumburl)
  })

  it('returns the name and Commons page of a missing file', () => {
    const data = { query: { pages: { '-1': { ns: 6, title: 'File:No such file.jpg', missing: '' } } } }
    expect(parseImageInfo(data, 'No such & file.jpg')).toEqual({
      type: 'image',
      fileName: 'No such & file.jpg',
      descriptionurl: 'https://commons.wikimedia.org/wiki/File:No_such_%26_file.jpg'
    })
    expect(parseImageInfo(null, 'x.jpg').descriptionurl).toBe('https://commons.wikimedia.org/wiki/File:x.jpg')
  })
})

describe('getImageLink', () => {
  const base = { url: 'https://orig', descriptionurl: 'https://page' }

  it('links JPEG and SVG files to the original', () => {
    expect(getImageLink({ ...base, mime: 'image/jpeg' })).toBe('https://orig')
    expect(getImageLink({ ...base, mime: 'image/svg+xml' })).toBe('https://orig')
  })

  it('links files browsers cannot display to their page', () => {
    expect(getImageLink({ ...base, mime: 'image/tiff' })).toBe('https://page')
    expect(getImageLink({ ...base, mime: 'application/sla' })).toBe('https://page')
    expect(getImageLink({ descriptionurl: 'https://page' })).toBe('https://page')
  })
})

describe('formatFileSize', () => {
  it('uses decimal units with at most one decimal', () => {
    expect(formatFileSize(512, 'en')).toBe('512 B')
    expect(formatFileSize(1500, 'en')).toBe('1.5 kB')
    expect(formatFileSize(2812345, 'en')).toBe('2.8 MB')
    expect(formatFileSize(3000000, 'en')).toBe('3 MB')
    expect(formatFileSize(1234567890, 'en')).toBe('1,234.6 MB')
  })

  it('formats the number for the locale', () => {
    expect(formatFileSize(2812345, 'ca')).toBe('2,8 MB')
  })

  it('returns an empty string for missing or zero sizes', () => {
    expect(formatFileSize(0, 'en')).toBe('')
    expect(formatFileSize(undefined, 'en')).toBe('')
  })
})

describe('formatImageMetadata', () => {
  it('joins dimensions and size', () => {
    expect(formatImageMetadata(imageinfo, 'en')).toBe('1138 × 1609 px · 2.8 MB')
    expect(formatImageMetadata(imageinfo, 'ca')).toBe('1138 × 1609 px · 2,8 MB')
  })

  it('omits missing or zero parts', () => {
    expect(formatImageMetadata({ width: 1200, height: 684 }, 'en')).toBe('1200 × 684 px')
    expect(formatImageMetadata({ width: 0, height: 0, size: 1500 }, 'en')).toBe('1.5 kB')
    expect(formatImageMetadata({}, 'en')).toBe('')
    expect(formatImageMetadata(undefined, 'en')).toBe('')
  })

  it('omits the dimensions of files that are not images', () => {
    expect(formatImageMetadata({ width: 100, height: 100, size: 1500, mime: 'application/sla' }, 'en')).toBe('1.5 kB')
  })
})
