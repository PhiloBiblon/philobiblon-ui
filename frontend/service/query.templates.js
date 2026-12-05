/**
 * Pure SPARQL template functions, free of any Nuxt/Pinia dependency so they can be
 * imported both by the app (via QueryService, which injects the configured prefix)
 * and by Node tooling (scripts/seed-cache) that must generate byte-identical queries
 * to the ones the frontend sends — the backend cache is keyed by the exact query text.
 */

const BITAGAP_DB = 'BITAGAP'
const CARTAS_TEXT = '[Cartas de]'

// Single source of truth for the FactGrid properties that link an item to a
// subject (#365/#517): reused by query.service.js's search filters, Tables.vue's
// item-detail subject_references and every search-forms/*.js subject autocomplete,
// so a future property change can't make one of them silently fall out of sync.
export const SUBJECT_PROPERTIES = ['P97', 'P121', 'P122', 'P243', 'P304', 'P422', 'P452', 'P608', 'P1031', 'P1094', 'P1278']

export function fillTemplate (template, replacements) {
  return template.replace(/{{(\w+)}}/g, (match, p1) => replacements[p1] || '')
}

export function addPrefixes (query, sparqlQueryPrefix) {
  if (sparqlQueryPrefix) {
    return `${sparqlQueryPrefix.replaceAll('\\n', '\n')} ${query}`
  } else {
    return query
  }
}

// Lang-aware queries fetch every UI language at once and project a ?lang var; the
// backend pivots the per-language rows into columns and the request's lang param picks
// which one is searched/displayed (with fallback to en done backend-side).
// Templates bind real labels to ?labelObj and alternative labels to ?aliasObj: only
// ?label is used as the displayed text, while ?aliases only feeds the search text
// (searchVars label,aliases), so an altLabel never becomes an item's visible label.
// The label and alias filters are separate fragments placed inside their own UNION
// branches: a shared expression over COALESCE(?labelObj, ?aliasObj) blocks the
// endpoint's filter pushdown and times out on the big tables.
export function generateSearchLangFiltersWithoutBind () {
  return `FILTER (lang(?labelObj) IN ('ca', 'es', 'en', 'gl', 'pt')) .
      BIND(lang(?labelObj) AS ?lang) .`
}

export function generateSearchLangFilters () {
  return `
      ${generateSearchLangFiltersWithoutBind()}
      BIND(STR(?labelObj) AS ?label) .
      `
}

export function generateAliasLangFiltersWithoutBind () {
  return `FILTER (lang(?aliasObj) IN ('ca', 'es', 'en', 'gl', 'pt')) .
      BIND(lang(?aliasObj) AS ?lang) .`
}

export function generateAliasLangFilters () {
  return `
      ${generateAliasLangFiltersWithoutBind()}
      BIND(STR(?aliasObj) AS ?aliases) .
      `
}

export function generateDescLangFilter (itemName) {
  // Self-contained: binds the desc's own language and joins on (?item, ?lang)
  // compatibility. A correlated FILTER (lang(?desc) = ?lang) referencing the outer
  // ?lang forces a catastrophic left-join plan on the endpoint.
  return `OPTIONAL {
        ?${itemName} schema:description ?descObj .
        FILTER (lang(?descObj) IN ('ca', 'es', 'en', 'gl', 'pt')) .
        BIND(lang(?descObj) AS ?lang) .
        BIND(STR(?descObj) AS ?desc) .
      }`
}

export function generateDescLangFilters (itemName) {
  return generateDescLangFilter(itemName)
}

export function generateSearchLangGroupPattern (itemName) {
  // the sameAs condition is used for redirections (one item is redirected to another one)
  return `
      OPTIONAL {
        {
          ?${itemName} rdfs:label ?labelObj .
        }
        UNION
        {
          ?${itemName} owl:sameAs ?real_target .
          ?real_target rdfs:label ?labelObj .
        }
        ${generateSearchLangFilters()}
      }
      ${generateDescLangFilters(itemName)}
      `
}

// BITAGAP subgroup membership (ORIG/CARTAS): instead of baking a constraining join +
// FILTER into the text when a subgroup is selected, every query computes each source
// record's membership as a reserved ?bg var inside a self-contained OPTIONAL (it
// re-matches the related subject labels it needs, so placement only requires the
// source var to be bound). The backend collects the values into the row's
// bitagap_groups column and the request's bitagapGroup param filters at search time.
function bitagapMembershipBind (labelVar) {
  return `BIND(IF(CONTAINS(STR(?${labelVar}), "${CARTAS_TEXT}"), 'CARTAS', 'ORIG') AS ?bg) .`
}

// The membership is computed inside a DISTINCT subquery so the endpoint materializes
// the (item, bg) table once and hash-joins it, instead of re-running the topic/label
// join per outer solution — the nested-loop form 500s on the bigger tables.
function generateBitagapGroupSubjectTopicFilters () {
  return `
        OPTIONAL {
          {
            SELECT DISTINCT ?item ?bg WHERE {
              ?item wdt:P243 ?related_topic_item .
              ?related_topic_item wdt:P476 ?related_topic_item_pbid .
              FILTER regex(?related_topic_item_pbid, '${BITAGAP_DB} subid ') .
              ?related_topic_item rdfs:label ?related_topic_item_label .
              ${bitagapMembershipBind('related_topic_item_label')}
            }
          }
        }
        `
}

export function generateBitagapGroupInstitutionFilters () {
  return `
        OPTIONAL {
          {
            SELECT DISTINCT ?item ?bg WHERE {
              ?related_work_item wdt:P476 ?related_work_item_pbid .
              FILTER regex(?related_work_item_pbid, '${BITAGAP_DB} texid ') .
              ?related_work_item wdt:P243 ?topic_item .
              ?topic_item rdfs:label ?topic_item_label .
              ?related_work_item wdt:P243 ?item .
              ${bitagapMembershipBind('topic_item_label')}
            }
          }
        }
        `
}

export function generateBitagapGroupWorkFilters () {
  // Unlike the old constraining filter, membership is restricted to BITAGAP subid
  // subjects (like every other table): ORIG/CARTAS only ever means BITAGAP topics,
  // and the unconstrained join over every P243 subject label is prohibitively
  // expensive on the full texid table.
  return generateBitagapGroupSubjectTopicFilters()
}

export function generateBitagapGroupPersonFilters () {
  return `
        OPTIONAL {
          {
            SELECT DISTINCT ?item ?bg WHERE {
              ?related_work_item wdt:P476 ?related_work_item_pbid .
              FILTER regex(?related_work_item_pbid, '${BITAGAP_DB} texid ') .
              ?related_work_item wdt:P243 ?topic_item .
              ?topic_item rdfs:label ?topic_item_label .
              ?related_work_item wdt:P703 ?item .
              ${bitagapMembershipBind('topic_item_label')}
            }
          }
        }
        `
}

export function generateBitagapGroupReferenceFilters () {
  return generateBitagapGroupSubjectTopicFilters()
}

export function generateBitagapGroupGeographyFilters () {
  return generateBitagapGroupSubjectTopicFilters()
}

export function generateBitagapGroupSubjectFilters () {
  // subid rows are subjects themselves: membership from the item's own labels.
  return `
        OPTIONAL {
          ?item rdfs:label ?bg_label .
          ${bitagapMembershipBind('bg_label')}
        }
        `
}

export function generateBitagapGroupManuscriptFilters () {
  return generateBitagapGroupSubjectTopicFilters()
}

export function generateBitagapGroupCnumFilters () {
  return generateBitagapGroupSubjectTopicFilters()
}

export function generateBitagapGroupFiltersForSubject (table) {
  // The subject autocompletes list subject items directly: membership from the
  // target's own labels, computed where ?target_item is bound (inner subquery).
  if (table === 'libid') { return '' }
  return `
        OPTIONAL {
          ?target_item rdfs:label ?bg_label .
          ${bitagapMembershipBind('bg_label')}
        }
        `
}

export function generateBitagapGroupFilters (table) {
  switch (table) {
    case 'insid':
      return generateBitagapGroupInstitutionFilters()
    case 'texid':
      return generateBitagapGroupWorkFilters()
    case 'libid':
      return ''
    case 'bioid':
      return generateBitagapGroupPersonFilters()
    case 'bibid':
      return generateBitagapGroupReferenceFilters()
    case 'geoid':
      return generateBitagapGroupGeographyFilters()
    case 'subid':
      return generateBitagapGroupSubjectFilters()
    case 'manid':
      return generateBitagapGroupManuscriptFilters()
    case 'cnum':
      return generateBitagapGroupCnumFilters()
  }
  return ''
}

export function filterQuery (query, table, sparqlQueryPrefix) {
  // No dimension is baked into the query text any more: every locale, database group
  // and BITAGAP subgroup shares one cache entry per field. Templates match all
  // databases ((.*)) and project the reserved ?lang/?db/?bg vars; the request's
  // lang/group/bitagapGroup params pick what is matched at search time.
  const replacements = {
    database: '(.*)',
    table,
    langFilter: generateSearchLangFilters(),
    langFilterWithoutBind: generateSearchLangFiltersWithoutBind(),
    aliasLangFilter: generateAliasLangFilters(),
    aliasLangFilterWithoutBind: generateAliasLangFiltersWithoutBind(),
    itemLangGroupPattern: generateSearchLangGroupPattern('item'),
    targetItemLangGroupPattern: generateSearchLangGroupPattern('target_item'),
    descLangFilter: generateDescLangFilters('item'),
    analyticItemDescLangFilter: generateDescLangFilters('analytic_item'),
    bitagapGroupFilter: generateBitagapGroupFilters(table),
    bitagapGroupSubjectFilter: generateBitagapGroupFiltersForSubject(table)
  }
  return addPrefixes(fillTemplate(query, replacements), sparqlQueryPrefix)
}

/**
 * Global search over the 8 PhiloBiblon tables, served by the backend cache
 * (POST /api/search with searchVars label,aliases,pbid,item). Fetches every UI
 * language at once, one result row per (item, pbid) and label/alias/desc value; the
 * backend pivots and merges them into one cached row per item with per-language
 * columns (first label wins, aliases joined, first desc wins), so no server-side
 * aggregation is needed — a GROUP BY over the whole dataset times out on Blazegraph.
 * The outer OPTIONAL keeps items without any label/alias/desc (their ?lang is
 * unbound; the backend falls back to pbid).
 * The top-level VALUES ?part block (never projected) makes the backend load it in
 * one part per table, one upstream request each: the whole query sits at FactGrid's
 * ~60 s timeout, while no single table takes more than ~25 s.
 */
export function globalSearchQuery (sparqlQueryPrefix) {
  const query =
  `
  SELECT ?item ?pbid ?lang ?label ?aliases ?desc
  WHERE {
    VALUES ?part { " bibid " " bioid " " geoid " " insid " " libid " " manid " " subid " " texid " }
    ?item wdt:P476 ?pbid .
    FILTER (CONTAINS(?pbid, ?part))
    OPTIONAL {
      { ?item rdfs:label ?label } UNION { ?item skos:altLabel ?aliases } UNION { ?item schema:description ?desc }
      BIND(lang(COALESCE(?label, ?aliases, ?desc)) AS ?lang)
      FILTER (?lang IN ('ca', 'es', 'en', 'gl', 'pt'))
    }
  }
  `
  return addPrefixes(query, sparqlQueryPrefix)
}

/** searchVars for globalSearchQuery: matches by label, alias, pbid and Q-number, like the old quick search. */
export const GLOBAL_SEARCH_VARS = 'label,aliases,pbid,item'

/**
 * Condition matching the items of one related table (refTable) that point to the item pbid,
 * through a direct claim or a statement qualifier. Binds ?item and ?item_pbid.
 */
export function refTableCondition (pbid, refTable) {
  const commonCondition = `
          ?item wdt:P476 ?item_pbid .
          FILTER regex(?item_pbid, '(.*) ${refTable.refTable} ') .`
  const properties = Array.isArray(refTable.property) ? refTable.property : [refTable.property]
  if (refTable.qualifier) {
    const statementCondition = properties.length > 1
      ? `VALUES ?ref_prop { ${properties.map(p => `p:${p}`).join(' ')} }
          ?item ?ref_prop ?related_prop .`
      : `?item p:${properties[0]} ?related_prop .`
    return `
          ${commonCondition}
          ${statementCondition}
          ?related_prop pq:${refTable.qualifier} wd:${pbid} .
        `
  } else {
    const directCondition = properties.length > 1
      ? `VALUES ?ref_prop { ${properties.map(p => `wdt:${p}`).join(' ')} }
          ?item ?ref_prop wd:${pbid} .`
      : `?item wdt:${properties[0]} wd:${pbid} .`
    return `
          ${commonCondition}
          ${directCondition}
        `
  }
}

/** UNION of refTableCondition over the refTables of one related-items group. */
export function refTableConditions (pbid, refTables) {
  let conditions = ''
  for (const refTable of refTables) {
    conditions += `${conditions === '' ? '{' : ' UNION {'}${refTableCondition(pbid, refTable)}}`
  }
  return conditions
}

/**
 * One query counting the related items of every group of an item page (#616): one UNION
 * branch per group, tagged with its index in ?group. Returns no row for an empty group.
 * Without prefixes.
 */
export function relatedItemsCountsQuery (pbid, groups) {
  const branches = groups
    .map((group, index) => `{
        ${refTableConditions(pbid, group.refTables)}
        BIND(${index} AS ?group)
      }`)
    .join('\n      UNION\n      ')
  return `
      SELECT ?group (COUNT(DISTINCT ?item) AS ?total)
      WHERE {
      ${branches}
      }
      GROUP BY ?group
      `
}

/**
 * Turns the simplified rows { group, total } of relatedItemsCountsQuery into an array of
 * groupCount totals indexed by group. Missing or unparsable totals count as 0; rows whose
 * group is out of range are ignored.
 */
export function countsByGroup (rows, groupCount) {
  const counts = new Array(groupCount).fill(0)
  for (const row of rows ?? []) {
    const group = parseInt(String(row?.group), 10)
    if (Number.isNaN(group) || group < 0 || group >= groupCount) { continue }
    const total = parseInt(String(row?.total), 10)
    counts[group] = Number.isNaN(total) ? 0 : total
  }
  return counts
}
