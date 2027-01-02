import WBK from 'wikibase-sdk'
import wbEdit from 'wikibase-edit'
import { QueryService } from '~/service/query.service'
import { OAuthService } from '~/service/oauth.service'
import { useAuthStore } from '~/stores/auth'
import { useItemCacheStore } from '~/stores/itemCache'
import { useQueryCacheStore } from '~/stores/queryCache'
import { createPropertyCache } from '~/service/property-cache'
import { getImageInfoUrl, parseImageInfo } from '~/service/images'

// Wikibase rejects string/monolingualtext/url/external-id values with leading or trailing
// whitespace ("White space found at the beginning/end of the value."). Rather than surfacing
// that as an error to the user, trim silently before every write (issue #556).
function trimStringsDeep (value) {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    // Leave whitespace-only strings untouched: Create.vue relies on a single space as a
    // placeholder to work around Wikibase rejecting an empty description (see PR #261).
    return trimmed === '' ? value : trimmed
  }
  if (Array.isArray(value)) {
    return value.map(trimStringsDeep)
  }
  if (value !== null && typeof value === 'object' && value.constructor === Object) {
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, trimStringsDeep(v)]))
  }
  return value
}

// wbsearchentities ranks a match in the requested language first, even an alias match whose
// displayed label doesn't start with the search ("CRAI Biblioteca..., Universitat de
// Barcelona" via the alias "Barcelona: CRAI..."), above an exact label in another language.
// Re-rank by the displayed label: exact first, then prefix, then the rest, keeping
// Wikibase's order inside each group.
function rankByLabel (results, search, normalize) {
  const term = normalize(search.trim())
  const rank = (result) => {
    const label = normalize(result.label || '')
    if (label === term) { return 0 }
    return label.startsWith(term) ? 1 : 2
  }
  return results
    .map((result, index) => ({ result, index, rank: rank(result) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ result }) => result)
}

// `oldValue` is left untouched: claim/qualifier update look up the currently stored snak by
// an exact value match, so trimming it could break that lookup against legacy padded data.
function trimEditParams (params) {
  if (Array.isArray(params)) {
    return params.map(trimEditParams)
  }
  if (params === null || typeof params !== 'object') {
    return params
  }
  const { oldValue, ...rest } = params
  const trimmed = trimStringsDeep(rest)
  return 'oldValue' in params ? { ...trimmed, oldValue } : trimmed
}

function withTrimmedValues (wbEditInstance) {
  const wrapped = {}
  for (const [namespace, methods] of Object.entries(wbEditInstance)) {
    if (methods === null || typeof methods !== 'object') {
      wrapped[namespace] = methods
      continue
    }
    wrapped[namespace] = {}
    for (const [name, fn] of Object.entries(methods)) {
      wrapped[namespace][name] = typeof fn === 'function'
        ? (params, ...rest) => fn(trimEditParams(params), ...rest)
        : fn
    }
  }
  return wrapped
}

export class WikibaseService {
  static PROPERTY_PBID = 'P476'
  static PROPERTY_FORMATTER_URL = 'P236'
  static PROPERTY_NOTES = 'P817'
  static BIBLIOGRAPHY_MAP = { BETA: 'Q254471', BITECA: 'Q256810', BITAGAP: 'Q256809' }
  static ITEM_PHILOBIBLON_PROPERTIES = 'Q394229'
  static PBID_PATTERN = /(?<group>.*) (?<tableid>.*) (?<num>\d+)/
  static QITEM_PATTERN = /^Q\d+$/
  static PITEM_PATTERN = /^P\d+$/

  static CONFIG_ORDER_PROPS_WIKI_PAGE = 'Ui_SortedProperties'
  static CONFIG_PROPERTY_AUTOCOMPLETE_PAGE = 'Ui_ControlledVocabulary'

  static BIBLIOGRAPHIES = new Set(['BETA', 'BITECA', 'BITAGAP'])

  // Languages requested for every entity: the five UI languages plus `de`, FactGrid's main
  // language, so getValueByLang's "first available" fallback keeps working for FactGrid-native
  // entities. Locale-independent, so entity URLs (and their cache keys) are shared across locales.
  static ENTITY_LANGUAGES = ['ca', 'de', 'en', 'es', 'gl', 'pt']

  constructor ({ config, $notification }) {
    this.$config = config
    // Wikibase reads go through the backend proxy: FactGrid's reputation check
    // redirects some browsers to a PoW challenge page that has no CORS headers.
    this.wbk = WBK({
      instance: this.joinUrl(config.apiBaseUrl, 'w/api.php'),
      // Only used to build the query string; the request itself goes to the backend (runSparqlQuery)
      sparqlEndpoint: config.sparqlEndpoint
    })
    this.wbEdit = withTrimmedValues(wbEdit({
      instance: config.apiBaseUrl
    }))
    this.$query = new QueryService({ config })
    this.$oauth = new OAuthService({ config })
    this.$notification = $notification
    this.cachedSearchEndpoint = this.joinUrl(config.apiBaseUrl, 'api/search')
    // Property entities are cached for the whole session, outside the query cache
    this.propertyCache = createPropertyCache(ids => this.fetchEntitiesUncached(ids))
  }

  async fetchEntitiesUncached (ids) {
    const url = this.wbk.getEntities({
      ids,
      languages: WikibaseService.ENTITY_LANGUAGES
    })
    const response = await fetch(url)
    if (response.status < 200 || response.status > 299) {
      throw new Error(response.statusText)
    }
    const data = await response.json()
    // MediaWiki reports most API errors with HTTP 200 and an `error` body
    if (data.error || !data.entities) {
      throw new Error(data.error?.info ?? 'wbgetentities returned no entities')
    }
    return data.entities
  }

  /**
   * Search a query's results through the backend DB cache (POST /api/search).
   * Returns { indexLoading, results: [{ text, value }] }; while indexLoading is true
   * the backend is materializing the query in the background and the caller should retry.
   */
  async cachedSearch (sparqlQuery, q, { searchVars, hint, limit, lang, group, bitagapGroup } = {}) {
    const params = new URLSearchParams({ q, sparqlQuery })
    if (searchVars) { params.set('searchVars', searchVars) }
    if (hint) { params.set('hint', hint) }
    if (limit) { params.set('limit', String(limit)) }
    if (lang) { params.set('lang', lang) }
    if (group && group !== 'ALL') { params.set('group', group) }
    if (bitagapGroup && bitagapGroup !== 'ALL') { params.set('bitagapGroup', bitagapGroup) }
    const response = await fetch(this.cachedSearchEndpoint, {
      method: 'POST',
      body: params.toString(),
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    })
    if (response.status < 200 || response.status > 299) {
      throw new Error(response.statusText)
    }
    return response.json()
  }

  getWbk () {
    return this.wbk
  }

  getWbEdit () {
    return this.wbEdit
  }

  getPBIDPattern () {
    return this.constructor.PBID_PATTERN
  }

  getQItemPattern () {
    return this.constructor.QITEM_PATTERN
  }

  getPItemPattern () {
    return this.constructor.PITEM_PATTERN
  }

  getQItemUrl (itemId) {
    return this.$config.wikibaseBaseUrl + '/wiki/Item:' + itemId
  }

  getPropertyUrl (propertyId) {
    return this.$config.wikibaseBaseUrl + '/wiki/Property:' + propertyId
  }

  // Transform wiki text to an object with first-level keys as statements and second-level keys as qualifiers
  parseSortedPropertiesConfig (inputText) {
    const result = {}

    try {
      const sections = inputText.split(/====(.+?)====/).filter(Boolean)

      for (let i = 0; i < sections.length; i += 2) {
        const sectionName = sections[i].trim().toLowerCase().split(' ')[0]
        const sectionContent = sections[i + 1].trim()

        const properties = {}
        const lines = sectionContent.split('\n')

        let currentProperty = null

        for (const line of lines) {
          try {
            if (line.startsWith('*')) {
              const [, property] = line.match(/\* ?(\S+)/)
              currentProperty = property.trim()
              if (this.getPItemPattern().test(currentProperty)) {
                if (!(currentProperty in properties)) {
                  properties[currentProperty] = []
                }
              } else {
                console.error(`Invalid property ${currentProperty} in section ${sectionName}: ${line}`)
                currentProperty = null
              }
            } else if (/^:: ?qualifier/.test(line)) {
              let [, qualifier] = line.match(/:: ?qualifier (\S+)/)
              qualifier = qualifier.trim()
              if (this.getPItemPattern().test(qualifier)) {
                if (currentProperty && !properties[currentProperty].includes(qualifier)) {
                  properties[currentProperty].push(qualifier)
                }
              } else {
                console.error(`Invalid qualifier ${qualifier} for property ${currentProperty} in section ${sectionName}: ${line}`)
              }
            } else {
              console.warn(`Ignored line: ${line}`)
            }
          } catch (error) {
            console.error(`Error in line '${line}': ${error}`)
          }
        }

        result[sectionName] = properties
      }
    } catch (error) {
      console.log(error)
    }

    if (process.env.debug) {
      console.log('sorted properties', result)
    }

    return result
  }

  async getClaimsOrderForNewItem (table) {
    return await this.getClaimsOrder(table, this.$config.wikibaseNewItemPage)
  }

  async getClaimsOrder (table, pageName = this.constructor.CONFIG_ORDER_PROPS_WIKI_PAGE) {
    const data = await this.getWikibasePage(pageName)
    if (data.error) {
       
      console.error(`Error fetching ui sorted page: ${data.error}`)
      return null
    } else {
      const fullOrder = this.parseSortedPropertiesConfig(data.parse.wikitext)
      if (table in fullOrder) {
        return fullOrder[table]
      } else {
         
        console.error(`Table ${table} not found in ui sorted page.`)
        return null
      }
    }
  }

  getOrderedQualifiers (qualifiers, qualifiersOrder) {
    if (qualifiersOrder) {
      const qualifiersKeys = Object.keys(qualifiers)
      const fullQualifiersOrder = [...new Set([...qualifiersOrder, ...qualifiersKeys])]
      return fullQualifiersOrder.reduce((result, key) => {
        if (Object.prototype.hasOwnProperty.call(qualifiers, key)) {
          result[key] = qualifiers[key]
        }
        return result
      }, {})
    } else {
      return qualifiers
    }
  }

  getOrderedValues (values, qualifiersOrder) {
    return values.map((value) => {
      if (value.qualifiers) {
        const clonedValue = { ...value }
        clonedValue.qualifiers = this.getOrderedQualifiers(clonedValue.qualifiers, qualifiersOrder)
        return clonedValue
      } else {
        return value
      }
    })
  }

  async getOrderedClaims (table, claims) {
    const claimsKeys = Object.keys(claims)
    let order = await this.getClaimsOrder(table)
    let orderKeys
    if (order) {
      orderKeys = Object.keys(order)
      // remove duplicated keys
      orderKeys = [...new Set([...orderKeys, ...claimsKeys])]
    } else {
      order = claims
      orderKeys = claimsKeys
    }
    return orderKeys.filter(key => Object.prototype.hasOwnProperty.call(claims, key)).map(key => ({
      property: key,
      values: this.getOrderedValues(claims[key], order[key]),
      hasQualifiers: claims[key].some(value => value.qualifiers && Object.keys(value.qualifiers).length),
      qualifiersOrder: order[key]
    }))
  }

  parseControlledVocabularySections (text) {
    const sectionRegex = /====\s*([\w]+)\s*\(.*?\)\s*====([\s\S]*?)(?=(====|$))/g
    const rowRegex = /\|\s*(.*?)\s*\|\|\s*(.*?)\s*\|\|\s*(.*?)\s*\|\|([\s\S]*?)(?=\|-|\|\})/g

    const result = {}

    let sectionMatch
    while ((sectionMatch = sectionRegex.exec(text)) !== null) {
      const sectionName = sectionMatch[1].trim()
      const sectionBody = sectionMatch[2]

      result[sectionName] = result[sectionName] || {}

      let rowMatch
      while ((rowMatch = rowRegex.exec(sectionBody)) !== null) {
        const property = rowMatch[1].trim()
        if (this.getPItemPattern().test(property)) {
          const bibliographies = rowMatch[2].split(',').map(b => b.trim()).filter(Boolean)
          if (bibliographies.every(b => this.constructor.BIBLIOGRAPHIES.has(b))) {
            const defaultValue = rowMatch[3].trim()
            if (this.getQItemPattern().test(defaultValue)) {
              const queryMatch = rowMatch[4].match(/<pre>\s*([\s\S]*?)\s*<\/pre>/)
              const query = queryMatch ? queryMatch[1].trim() : rowMatch[4].trim()
              for (const biblio of bibliographies) {
                if (!result[sectionName][biblio]) {
                  result[sectionName][biblio] = {}
                }
                if (result[sectionName][biblio][property]) {

                  console.error(`Duplicate entry for property ${property} and bibliography ${biblio} in section ${sectionName}: ${rowMatch}`)
                }
                result[sectionName][biblio][property] = {
                  default_value: defaultValue,
                  query
                }
              }
            } else {
               
              console.error(`Invalid default value ${defaultValue} in section ${sectionName}: ${rowMatch}`)
            }
          } else {
             
            console.error(`Invalid bibliography ${bibliographies} in section ${sectionName}: ${rowMatch}`)
          }
        } else {
           
          console.error(`Invalid property ${property} in section ${sectionName}: ${rowMatch}`)
        }
      }
    }
    if (process.env.debug) {
       
      console.log('autocomplete:', result)
    }
    return result
  }

  async getControlledVocabularyConfig (table, bibliography) {
    let sections
    if (this.controlledVocabularyConfig) {
      sections = this.controlledVocabularyConfig
    } else {
      const data = await this.getWikibasePage(this.constructor.CONFIG_PROPERTY_AUTOCOMPLETE_PAGE)
      if (data.error) {
         
        console.error(`Error fetching property autocomplete config page: ${data.error.info}`)
        return null
      }
      sections = this.parseControlledVocabularySections(data.parse.wikitext)
      this.controlledVocabularyConfig = sections
    }
    if (table in sections) {
      if (bibliography in sections[table]) {
        return sections[table][bibliography]
      } else {
         
        console.error(`Bibliography ${bibliography} not found for table ${table} in property autocomplete config page.`)
        return null
      }
    } else {
       
      console.error(`Table ${table} not found in property autocomplete config page.`)
      return null
    }
  }

  // `lang` is kept for callers; the requested languages are WikibaseService.ENTITY_LANGUAGES
  getEntity (id, lang, bypassCache = false) {
    if (!bypassCache && this.isPropertyId(id)) {
      return this.propertyCache.get(id)
    }
    const url = this.wbk.getEntities({
      ids: [id],
      languages: WikibaseService.ENTITY_LANGUAGES
    })
    return this.wbFetcher(url, bypassCache)
      .then((data) => {
        return data.entities[id]
      })
  }

  // Retries a just-created entity a few times with backoff, to ride out read-after-write replication lag.
  async getEntityWithRetry (id, lang, attempts = 3, baseDelayMs = 300) {
    let lastError
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        // Bypass the query cache: a first attempt hitting replication lag can cache a
        // `missing` response, and reusing it would make every retry return the same
        // stale result instead of re-fetching from Wikibase.
        const entity = await this.getEntity(id, lang, true)
        // Wikibase marks a not-yet-replicated entity as `{ id, missing: '' }` — an empty
        // string, which is falsy, so `!entity.missing` would wrongly accept the stub.
        if (entity && entity.missing === undefined) {
          return entity
        }
      } catch (error) {
        lastError = error
      }
      if (attempt < attempts) {
        await new Promise(resolve => setTimeout(resolve, baseDelayMs * attempt))
      }
    }
    throw lastError ?? new Error(`Entity ${id} not available after ${attempts} attempts`)
  }

  // `lang` is kept for callers; the requested languages are WikibaseService.ENTITY_LANGUAGES
  async getEntities (ids, lang) {
    const propertyIds = ids.filter(id => this.isPropertyId(id))
    const otherIds = ids.filter(id => !this.isPropertyId(id))
    const [properties, others] = await Promise.all([
      propertyIds.length ? this.propertyCache.getMany(propertyIds) : {},
      otherIds.length
        ? this.wbFetcher(this.wbk.getEntities({
          ids: otherIds,
          languages: WikibaseService.ENTITY_LANGUAGES
        })).then(data => data.entities)
        : {}
    ])
    return { ...others, ...properties }
  }

  // Loads the given properties into the session cache in batches; never rejects.
  // Duplicates and non-property ids are ignored.
  prefetchProperties (ids) {
    return this.propertyCache.prefetch(ids.filter(id => this.isPropertyId(id)))
  }

  isPropertyId (id) {
    return typeof id === 'string' && id.startsWith('P')
  }

  getEntityLabel (table, id, lang) {
    const itemCache = useItemCacheStore()
    const cacheKey = this.getLabelCacheKey(table, id, lang)
    const cachedValue = itemCache.cache[cacheKey]
    if (cachedValue) {
      return cachedValue
    } else {
      return this.getEntity(id, lang)
        .then((entity) => {
          let propertyLabel = this.getAlternativeLabel(table, entity, lang)
          if (!propertyLabel) {
            propertyLabel = this.getValueByLang(
              entity.labels,
              lang
            )
          }
          itemCache.addEntry({
            key: cacheKey,
            value: propertyLabel
          })
          return propertyLabel
        })
    }
  }

  getLabelCacheKey (table, id, lang) {
    return table ? `${id}_${lang}_${table}` : `${id}_${lang}`
  }

  getAlternativeLabel (table, entity, lang) {
    if (entity.claims?.P8) {
      const philobiblonPropertyStatement = entity.claims.P8
        .find(claim => claim.mainsnak.datavalue?.value?.id === this.constructor.ITEM_PHILOBIBLON_PROPERTIES
        )
      if (philobiblonPropertyStatement) {
        const customLabel =
          philobiblonPropertyStatement.qualifiers?.P34
            ?.map(q => q.datavalue)
            ?.filter(dv => dv?.value?.language === lang)
            ?.map((dv) => {
              const text = dv.value.text
              const match = text.match(/^(.*)\s*\[(.+)\]$/)
              return match ? { label: match[1], labelTable: match[2] } : null
            })
            ?.find(obj => obj && obj.labelTable === table)
            ?.label
        if (customLabel) {
          return {
            value: customLabel,
            language: lang
          }
        }
      }
    }
  }

  getWikibasePage (pageName, bypassCache = false) {
    const url = `${this.joinUrl(this.$config.apiBaseUrl, 'w/api.php')}?action=parse&page=${pageName}&prop=wikitext&formatversion=2&format=json`
    return this.wbFetcher(url, bypassCache)
  }

  wbFetcher (url, bypassCache = false) {
    const urlHash = this.hashCode(url)
    if (!bypassCache) {
      const entry = this.getResultsFromCache(urlHash)
      if (entry) {
        return Promise.resolve(entry.value)
      }
    }

    return fetch(url)
      .then((response) => {
        if (response.status >= 200 && response.status <= 299) {
          return response.json()
        } else {
          throw new Error(response.statusText)
        }
      })
      .then((data) => {
        if (!bypassCache) {
          useQueryCacheStore().addEntry({
            key: urlHash,
            value: data
          })
        }
        return data
      })
  }

  getEntityFromPBID (pbid) {
    return this.runSparqlQuery(
      this.$query.entityFromPBIDQuery(pbid),
      true
    ).then((results) => {
      if (results && results.length > 0) {
        const first = results[0]
        return typeof first === 'string' ? first : (first.item ?? null)
      } else {
        return null
      }
    })
  }

  getWbValue (property, datatype, datavalue, lang) {
    if (datatype === 'external-id') {
      return this.getEntity(property, lang).then((entity) => {
        if (entity.claims && this.constructor.PROPERTY_FORMATTER_URL in entity.claims) {
          const url = entity.claims[this.constructor.PROPERTY_FORMATTER_URL][0]
            .mainsnak.datavalue.value.replace('$1', encodeURIComponent(datavalue))
          return { value: datavalue, url, type: 'external-id' }
        } else {
          return { value: datavalue, type: 'text' }
        }
      })
    } else if (datatype === 'wikibase-item') {
      if (datavalue) {
        return this.getEntity(datavalue.id, lang).then((entity) => {
          const label = this.getValueByLang(entity.labels, lang)
          if (this.isEntityFromPB(entity)) {
            return {
              property,
              value: label.value,
              language: label.language,
              type: 'entity',
              item: datavalue.id,
              pbid: this.getPBID(entity)
            }
          } else {
            return {
              property,
              value: label.value,
              language: label.language,
              type: 'entity',
              item: datavalue.id
            }
          }
        })
      } else {
        return {
          property,
          value: '',
          language: null,
          type: 'entity',
          item: null
        }
      }
    } else if (datatype === 'wikibase-property' && datavalue) {
      return this.getEntity(datavalue.id, lang).then(entity => ({
        value: this.getValueByLang(entity.labels ?? {}, lang).value || datavalue.id,
        url: this.getPropertyUrl(datavalue.id),
        type: 'property'
      }))
    } else if (datatype === 'geo-shape' && datavalue) {
      return {
        value: datavalue,
        url: `https://commons.wikimedia.org/wiki/${encodeURIComponent(datavalue.replaceAll(' ', '_'))}`,
        type: 'geo-shape'
      }
    } else if (datatype === 'string') {
      return { value: datavalue, type: 'text' }
    } else if (datatype === 'monolingualtext') {
      return {
        value: datavalue?.text,
        language: datavalue?.language,
        type: 'text-lang',
        showLanguage: true
      }
    } else if (datatype === 'time') {
      let isJulian = false
      if (datavalue?.calendarmodel === 'http://www.wikidata.org/entity/Q1985727') {
        isJulian = false
      } else if (datavalue?.calendarmodel === 'http://www.wikidata.org/entity/Q1985786') {
        isJulian = true
      }
      return {
        value: (datavalue === null) ? null : this.wbk.wikibaseTimeToSimpleDay(datavalue),
        calendar: isJulian ? 'Julian' : 'Gregorian',
        type: 'time'
      }
    } else if (datatype === 'commonsMedia') {
      if (datavalue) {
        return fetch(getImageInfoUrl(datavalue))
          .then(response => response.json())
          .catch(() => null)
          .then(data => parseImageInfo(data, datavalue))
      } else {
        return {
          descriptionurl: '',
          url: '',
          fileName: '',
          type: 'image'
        }
      }
    } else {
      return { value: datavalue, type: datatype }
    }
  }

  isEntityFromPB (entity) {
    const pbIdValue = this.getPBID(entity)
    if (pbIdValue) {
      if (
        pbIdValue.includes('insid') ||
        pbIdValue.includes('libid') ||
        pbIdValue.includes('manid') ||
        pbIdValue.includes('bioid') ||
        pbIdValue.includes('bibid') ||
        pbIdValue.includes('texid') ||
        pbIdValue.includes('geoid') ||
        pbIdValue.includes('cnum') ||
        pbIdValue.includes('subid')
      ) {
        return true
      }
    }
    return false
  }

  getPBID (entity, database = null, table = null) {
    if (!entity.claims.P476) {
      return null
    }
    if (database || table) {
      for (const claimValue of entity.claims.P476) {
        const pbid = claimValue.mainsnak.datavalue.value
        const parsedPBID = this.parsePBID(pbid)
        if ((database === null || database === 'ALL' || database === parsedPBID.group) &&
          (table === null || table === parsedPBID.tableid)) {
          return pbid
        }
      }
      return null
    }
    return entity.claims.P476[0].mainsnak.datavalue.value
  }

  getValueByLang (obj, lang) {
    if (obj[lang]) {
      return {
        value: obj[lang].value,
        language: lang
      }
    } else if (obj.en) {
      return {
        value: obj.en.value,
        language: 'en'
      }
    } else if (obj.es) {
      return {
        value: obj.es.value,
        language: 'es'
      }
    } else if (Object.keys(obj).length > 0) {
      const defaultLang = Object.keys(obj)[0]
      return {
        value: obj[defaultLang].value,
        language: defaultLang
      }
    } else {
      return {
        value: '',
        language: lang
      }
    }
  }

  runSparqlQuery (query, minimize = false, useInternalCache = true) {
    if (process.env.debug) {

      console.log(`run sparlql query:\n${query}\ninternal cache: ${useInternalCache}`)
    }

    let queryHash = null
    if (useInternalCache) {
      queryHash = this.hashCode(query)
      const entry = this.getResultsFromCache(queryHash)
      if (entry) {
        return Promise.resolve(entry.value)
      }
    }

    // Goes through the backend: FactGrid's reputation check can redirect browsers to a challenge page.
    const url = this.joinUrl(this.$config.apiBaseUrl, 'api/sparql')
    const sparql = this.wbk.sparqlQuery(query).split('?')[1]

    const options = {
      method: 'POST',
      body: sparql,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }

    return fetch(url, options)
      .then((response) => {
        if (response.status >= 200 && response.status <= 299) {
          return response.json()
        } else {
          throw this.sparqlHttpError(response)
        }
      })
      .then(results => this.wbk.simplify.sparqlResults(results, { minimize }))
      .then((simplifiedResults) => {
        if (useInternalCache) {
          useQueryCacheStore().addEntry({
            key: queryHash,
            value: simplifiedResults
          })
        }
        return simplifiedResults
      })
  }

  /**
   * Error for a non-2xx answer of /api/sparql. statusText is empty over HTTP/2, so the status goes in the
   * message. 502/503/504 (challenge, timeout, endpoint down) are named TimeoutError so that useNotifyError
   * shows the "could not connect" message instead of the generic one.
   */
  sparqlHttpError (response) {
    const error = new Error(`SPARQL request failed (${response.status})`)
    error.status = response.status
    if ([502, 503, 504].includes(response.status)) {
      error.name = 'TimeoutError'
    }
    return error
  }

  getResultsFromCache (hash) {
    const entry = useQueryCacheStore().cache[hash]
    if (entry) {
      if (process.env.debug) {
         
        console.log('cache hit')
      }
      return entry
    }
    return null
  }

  /**
   * Returns a hash code from a string
   * @param  {String} str The string to hash.
   * @return {Number}    A 32bit integer
   * @see http://werxltd.com/wp/2010/05/13/javascript-implementation-of-javas-string-hashcode-method/
   */
  hashCode (str) {
    let hash = 0
    for (let i = 0, len = str.length; i < len; i++) {
      const chr = str.charCodeAt(i)
      hash = (hash << 5) - hash + chr
      hash |= 0 // Convert to 32bit integer
    }
    return hash
  }

  async searchEntityByName (search, language, uselang, type) {
    try {
      const searchOptions = {
        search,
        uselang,
        language,
        type
      }

      const url = await this.getWbk().searchEntities(searchOptions)

      const response = await fetch(url)
      const result = await response.json()

      return result.search && rankByLabel(result.search, search, str => this.$query.normalize(str))
    } catch (error) {
       
      console.error('Error during search:', error)
    }
  }

  async formatQualifierSnak (snak, locale) {
    const dv = snak.datavalue
    if (!dv) return ''
    if (dv.type === 'wikibase-entityid') {
      const entity = await this.getEntity(dv.value.id, locale)
      const label = this.getValueByLang(entity?.labels || {}, locale)
      return label?.value || ''
    } else if (dv.type === 'time') {
      return this.wbk.wikibaseTimeToSimpleDay(dv.value) || ''
    } else if (dv.type === 'monolingualtext') {
      return dv.value?.text || ''
    } else {
      return String(dv.value ?? '')
    }
  }

  async getRelatedItems (pbid, refTables, currentPage, resultsPerPage) {
    return await this.runSparqlQuery(
      this.$query.getRelatedItems(pbid, refTables, currentPage, resultsPerPage),
      true
    )
  }

  async getTableLastItem (database, table) {
    return await this.runSparqlQuery(
      this.$query.getTableLastItem(database, table),
      true
    )
  }

  joinUrl (baseUrl, path) {
    if (!baseUrl || !path) {
      return ''
    }

    if (!baseUrl.endsWith('/')) {
      baseUrl += '/'
    }

    if (path.startsWith('/')) {
      path = path.substring(1)
    }

    return baseUrl + path
  }

  parsePBID (pbid) {
    const {
      groups: { group, tableid, num }
    } = this.getPBIDPattern().exec(pbid)
    return { group, tableid, num }
  }

  async getCsrfToken () {
    try {
      const csrfResponse = await fetch(
        `${this.$config.apiBaseUrl}/w/api.php?action=query&meta=tokens&type=csrf&format=json`,
        {
          method: 'GET',
          headers: useAuthStore().authHeaders
        }
      )
      const csrfData = await csrfResponse.json()
      const csrfToken = csrfData?.query?.tokens?.csrftoken

      if (!csrfToken) {
        throw new Error('Failed to fetch CSRF token')
      }

      return csrfToken
    } catch (error) {
      console.error('Failed to fetch CSRF token', error)
      return error
    }
  }

  async getDiscussionPage (itemId, bypassCache = false) {
    const data = await this.getWikibasePage(`Item_talk:${itemId}`, bypassCache)
    return { title: data.parse?.title, value: data.parse?.wikitext }
  }

  async updateDiscussionPage (itemId, text) {
    try {
      const title = `Item talk:${itemId}`
      const csrfToken = await this.getCsrfToken()

      const response = await fetch(
        `${this.$config.apiBaseUrl}/w/api.php?action=edit&format=json`,
        {
          method: 'POST',
          headers: {
            ...useAuthStore().authHeaders,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({
            title,
            text,
            token: csrfToken
          })
        }
      )

      return await response
    } catch (error) {
      console.error('Error updating discussion page:', error)
    }
  }
}
