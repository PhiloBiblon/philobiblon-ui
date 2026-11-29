# SPARQL Caching

This document explains how the backend caches SPARQL query results.

## Why Cache SPARQL Queries?

SPARQL queries can be expensive:

- **Network latency**: Round-trip to SPARQL endpoint
- **Query execution time**: Complex queries take seconds (the global-search query loads the whole dataset)
- **Resource usage**: CPU and memory on SPARQL server

Caching provides:

- **Faster response times**: Instant results for cached queries
- **Reduced load**: Fewer requests to SPARQL endpoint
- **Better UX**: Snappier search interface

## Architecture

`POST /api/search` is served by a **DB-backed materialized cache** (`SparqlCacheServiceImpl`),
persisted in the embedded H2 database so it survives restarts and deploys.

```mermaid
flowchart LR
    FE["Frontend\nAutocompleteField / Simple.vue"] -->|"POST /api/search (v=2)\nsparqlQuery + q + searchVars + lang"| SVC["SparqlCacheService"]
    SVC -->|"SQL LIKE candidates\n+ Java re-rank"| DB[("H2\ncached_query\ncached_query_row")]
    SVC -->|"background load\n(retry + backoff)"| SE["SPARQL Endpoint"]
```

### Data model

| Table | Purpose |
|---|---|
| `cached_query` | Registry of every query ever received: SHA-256 hash (PK, over `searchVars + "\n" + queryText`), the **full query text** (so the backend can re-execute it without any client), `search_vars`, `lang_aware` (query projects `?lang`), `db_aware` (query projects `?db`), current `generation` (0 = never loaded), `created_at` / `last_refreshed_at` / `last_accessed_at`, `last_error`, `label_hint`, `usage_total`, `source_tables` (padded tokens like `" manid copid "`: the tables the query walks, derived from its text at registration and backfilled at startup when missing or empty: every `'(.*) <table> '` pbid pattern and every `" <table> "` value of a `VALUES ?part` block), `dirty` (must be reloaded; set by change detection, cleared only by a successful load) |
| `cached_query_row` | One row per query result. Lang-aware queries fill one `label_xx` / `search_text_xx` column pair per UI language (en, ca, es, gl, pt); legacy per-language queries fill the single `label` / `search_text` pair. `search_text_xx` is the normalized composition of the query's `searchVars` values in that language; the full value map is stored as JSON `payload` (per-language values under `label_xx` / `aliases_xx` / `desc_xx` keys). Db-aware queries additionally fill `db_groups` — the row's database-group membership as space-delimited padded tokens (`" BETA BITECA "`). `item_id` is the Q-ID the row represents (first non-null of `item` / `target_item` / `analytic_item`). Indexed by `(query_hash, generation)` and by `item_id` |
| `cache_refresh_state` | Single row: `last_change_poll_at` (watermark of the change detection), `last_full_refresh_at` (weekly full-refresh clock), `last_change_detection_error` / `_at` (last detection failure) |

The cache key is the **exact query text** — the frontend and the seed tooling
(`scripts/seed-cache/`) share the same template code (`frontend/service/query.templates.js`)
so they generate byte-identical queries.

### One query for all languages

Frontend query templates are **language-free**: instead of one query per UI language
(5 cache entries per logical query), each query fetches labels/descriptions in all five
languages at once and projects a `?lang` var. At load time the backend pivots the
per-language solutions into **one row per item with per-language columns**, grouping by
the values of every projected var except `?lang` and the per-lang vars
(`label`/`aliases`/`desc`). Languages with no value are fallback-filled at
materialization time (en → first non-empty language → `pbid`), so an item labeled only
in English is still findable — and displayed — under any UI language.

The v=2 request carries an optional `lang` param (default `en`, 400 on unknown values):
it selects which `search_text_xx` column the SQL `LIKE` targets and which
label/desc/aliases are returned. Display resolution falls back per field
(requested lang → en → any). Legacy queries (no `?lang` projection) ignore the param.

### One query for all databases

The database group (BETA/BITECA/BITAGAP) is likewise no longer baked into the query
text. Templates match every group (`(.*)` in the pbid regex) and bind each source
record's pbid prefix as a reserved `?db` var, projected alongside the results. During
the pivot `?db` is excluded from the grouping key and its values are collected into
the row's `db_groups` membership — crucially, in most autocomplete queries the
database filter applies to a *related* source record (e.g. "authors of works in
BETA"), so one cached row can legitimately belong to several groups at once.

The v=2 request carries an optional `group` param (`BETA`/`BITECA`/`BITAGAP`; absent
or `ALL` means no filter; 400 on unknown values): it ANDs a membership `LIKE` over
`db_groups` into the candidate query. It is ignored for non-db-aware queries.

### One query for all BITAGAP subgroups

The BITAGAP thematic subgroups (ORIG/CARTAS, i.e. whether a related BITAGAP subject
label contains the `[Cartas de]` marker) follow the same membership model. Every
query computes each source record's membership in a self-contained OPTIONAL that
binds a reserved `?bg` var — per table, from the labels of the related BITAGAP subid
topics, of the subjects of related BITAGAP texids, or of the item's own labels (subid
and the subject autocompletes). An item reachable via both kinds of subjects belongs
to both; an item with no related BITAGAP subject belongs to neither and is excluded
whenever a subgroup filter is requested (matching the old constraining-join
semantics). Collected values land in the row's `bitagap_groups` column and the
optional `bitagapGroup` param (`ORIG`/`CARTAS`; absent or `ALL` → no filter; 400 on
unknown values; ignored for non-bg-aware queries) filters at search time. libid has
no subgroup semantics and its templates carry no `?bg`.

This membership OPTIONAL runs on every load and nightly refresh of every affected
query — the cost of serving subgroup selections instantly from the same single entry
per field. It also structurally fixed a long-standing bug: the old subject-autocomplete
subgroup filter referenced `?label` inside a subquery where it is never bound, so any
ORIG/CARTAS selection returned zero subject options.

### Request flow (v=2 contract)

1. Hash the incoming `searchVars` + `sparqlQuery`.
2. Unknown query → validate it with `SparqlQueryValidator` (it must parse, be a
   `SELECT`/`ASK` and use no `SERVICE` other than `wikibase:label`; 400 otherwise,
   nothing persisted; see the `/api/sparql` section of [architecture.md](architecture.md)),
   check the registration cap (503 `Search cache is full` when `cached_query` already
   holds `search.cache.maxRegisteredQueries` rows, failed ones included; logged as WARN
   with the hint and count), register it (detecting
   `lang_aware` from the projection), schedule a **background load** (single-flight:
   concurrent misses share one execution) and answer immediately with
   `{"indexLoading": true, "results": []}`. The frontend shows a loading message and
   retries.
3. Known query → SQL `LIKE` per search word (AND-ed, so reordered multi-word terms
   match) over the requested language's `search_text_xx` column (or legacy
   `search_text`), plus a `db_groups` membership filter when a `group` was requested
   on a db-aware query; re-rank the candidates in Java (`SearchServiceImpl.rank`),
   rebuild `Option`s from the JSON payload with the per-language keys resolved for
   the requested language. Already-registered queries are not re-validated and keep
   being served and refreshed when the cap is reached; eviction frees slots.

### Loading, refresh and eviction

- **Loads** execute with a forced HTTP/1.1 client, a 15-minute timeout and exponential
  backoff retries (`search.index.retry.*`), applied to each upstream part on its own
  (see [Partitioned loads](#partitioned-loads); an unpartitioned query is one part). Results swap in under a new *generation*;
  on failure or an empty re-load the previous generation keeps serving. A successful load
  clears the query's `dirty` flag; a failed or empty one leaves it set, so the query is
  retried the next night. Only upstream requests are retried: any other load failure (e.g.
  saving the rows) fails at once and is logged as not retried.
- **Usage tracking** (observability and eviction only): every warm hit increments an in-memory
  per-query counter, persisted to `usage_total` with the same throttling (at most once per
  hour) as `last_accessed_at`. Pending counts are flushed before the nightly eviction, so a
  query touched only minutes ago is never mistaken for unused.
- **Nightly cron** (`search.index.refreshCron`, default 03:00): flushes pending usage,
  evicts queries not accessed for `search.cache.evictAfterDays` (default 30), then asks the
  change tracker what to reload:
  - **Change detection**: FactGrid's `list=recentchanges` (edits/new) and `list=logevents`
    (deletions) in the item namespace since the last watermark (minus `overlapMinutes`).
    A query is marked `dirty` when a changed item belongs to one of its `source_tables`
    (tables resolved from the items' pbid with a light SPARQL lookup; deleted items from
    their cached payload), or when one of its cached rows represents a changed item
    (`item_id`).
  - `full` mode (first run, `fullEveryDays` since the last full refresh, or more than
    `maxChangedItems` changed items): every registered query is reloaded.
  - `changes` mode: dirty queries, never-loaded queries and queries with unknown
    `source_tables` are reloaded.
  - `detection-unavailable` mode (the feed could not be read: error logged, stored in
    `cache_refresh_state`, watermark untouched): only queries already dirty from previous
    nights and never-loaded ones. There is no usage-based fallback; the weekly full refresh
    still runs, so staleness is bounded by `fullEveryDays`.
  Cross-table `?bg` and `owl:sameAs` dependencies are only covered by the weekly full refresh.
- **Startup**: no full refresh (the H2 file persists); only orphan-row cleanup and
  resuming queries that never completed a load.

### Partitioned loads

FactGrid's Blazegraph kills any query after ~60 s, and the heaviest cached queries sit at
that limit when run whole (the global search took ~58 s, texid simple search ~34 s with
frequent retries). A query can therefore declare the **parts** the loader sends upstream
one by one, with a reserved `VALUES ?part { … }` block:

```sparql
SELECT ?item ?pbid ?lang ?label ?aliases ?desc
WHERE {
  VALUES ?part { " bibid " " bioid " … " texid " }
  ?item wdt:P476 ?pbid .
  FILTER (CONTAINS(?pbid, ?part))
  …
}
```

- The block must be an element of the **top-level group** of the `WHERE` clause, have
  **2 or more rows** and `?part` as its **only** variable, and `?part` must **not be
  projected** (it would enter the pivot key). Anything else — no block, a block nested in an
  `OPTIONAL`/`UNION`/subquery, extra variables, a single row, a projected `?part` — loads the
  query whole, with its text sent upstream unchanged.
- `SparqlQueryPartitioner` parses the query with Jena, replaces the block with a one-row
  block per value and serializes each part again: equivalent but not byte-identical, and
  carrying Blazegraph's built-in prefixes explicitly. The cache key (hash of the original
  text), `/api/search` and `/api/sparql` are unaffected.
- Parts run **sequentially** (only one request of ours upstream at a time, as before) and
  each is **retried on its own** with the usual backoff. Every part is read fully into memory
  before it is pivoted, and all parts feed one row builder, so an item whose bindings span
  parts still becomes one pivoted row.
- The generation stays **atomic**: if one part exhausts its retries, the parts already
  fetched are discarded, nothing is saved, the previous generation keeps serving, `dirty`
  stays set, and `lastError` (plus the ERROR log) names the failed part (`part 3/8: …`).
- Currently partitioned: the global search (one part per table) and texid simple search
  (one part per database: `BETA `/`BITECA `/`BITAGAP `).
- Why not other splits: a **trailing** `VALUES` clause (after the `WHERE`) makes Blazegraph
  return an empty result, hence the block inside the group; `LIMIT`/`OFFSET` paging costs
  everything before each page (`OFFSET 740000` took 46 s) and the `ORDER BY` it needs to be
  stable times out.

### Configuration

```properties
search.cache.evictAfterDays=30      # drop queries unused for N days
search.cache.candidateLimit=1000    # SQL LIKE candidate window before re-ranking
search.cache.maxResultLimit=300     # server-side cap for returned options
search.cache.loadConcurrency=2      # background loader threads
search.cache.maxRegisteredQueries=500  # registered queries (all replayed by the refresh); new ones beyond get 503
search.cache.refresh.fullEveryDays=7        # reload every query at least this often
search.cache.refresh.maxChangedItems=30000  # more changed items than this triggers a full refresh
search.cache.refresh.overlapMinutes=60      # change window starts this long before the last poll
wikibase.itemNamespace=120                  # namespace of items in the change feeds
search.index.refreshCron=0 0 3 * * *
search.index.retry.maxAttempts=5
search.index.retry.initialBackoffMs=10000
search.index.retry.backoffMultiplier=4
```

### Observability

`GET /api/search/cache/status` reports, per registered query: hint, snippet, generation,
row count, last refresh/access, last error, `dirty`, `sourceTables`, the lifetime usage counter and whether a load is in
flight, plus the change-detection state (`lastChangePollAt`, `lastFullRefreshAt`,
`lastChangeDetectionError`, `lastChangeDetectionErrorAt`) and totals — including `dbFileSizeBytes`,
the actual size of the H2 MVStore file on disk (also logged at the end of every nightly
refresh). Every generation swap deletes a batch of rows and inserts a similarly-sized
new one; H2 doesn't rewrite deleted space in place, so this delete/insert churn is
reclaimed by MVStore's own background compaction (`AUTO_COMPACT_FILL_RATE`, 90% by
default) rather than anything this app triggers. `dbFileSizeBytes` is how to notice, over
time, whether that default compaction is keeping pace with the churn — not a signal that
triggers any automatic action.

### Seeding

See `scripts/seed-cache/README.md`: a Node generator emits every autocomplete/global
query the frontend can send (byte-identical), and a curl executor fires them and polls
until all indexes are materialized. Needed only for the initial seed of an environment
or after changing filter templates — periodic refresh is the backend's own cron.

## Frontend cache

Independent of the backend cache, `stores/queryCache.js` keeps a small in-memory cache
(2-minute TTL, 100 entries, keyed by query hash) for the direct-to-endpoint SPARQL
queries used by the result grids. It does not apply to `/api/search`.

## History

Until 2026 the backend had two mechanisms: an in-memory Caffeine `LoadingCache`
(blob per query, lost on restart, no retries) behind `/api/search` +
`/api/sparql/query`, and a separate DB-backed language index behind
`/api/search/quick`. They were unified into the model above; the `/api/search/quick`
alias and the param-less legacy `/api/search` contract were later removed, leaving
`v=2` as the only contract. The orphaned `SEARCH_ITEM` table from the old language
index is not dropped by `ddl-auto=update`; it is harmless to leave, or can be removed
manually (`DROP TABLE SEARCH_ITEM` via the dev H2 console).

Originally each UI language and each database group produced its own query text and
therefore its own cache entry (×5 languages, ×4 groups per field). Queries were later
made language- and database-free (see the sections above). All of these iterations
happened on one branch before any deployment, so no intermediate contract or query
shape ever shipped: the transition visible in production is a single jump from the
pre-unification SPA (which calls the removed `/quick` and param-less endpoints, and
breaks until the browser reloads it) to the final model. Queries that don't project
the reserved `?lang`/`?db` vars still work through the plain single-column path —
that is the v=2 base case for arbitrary SPARQL, not a compatibility shim.

The nightly refresh used to reload only the queries used since their last refresh
(`usage_since_refresh`, `search.cache.refresh.requireUsage`). It was replaced by the
change-driven refresh above and the usage-based strategy was removed entirely. The
`usage_since_refresh` column is left behind by `ddl-auto=update` and is unused; it can be
dropped manually with `ALTER TABLE cached_query DROP COLUMN usage_since_refresh`.
