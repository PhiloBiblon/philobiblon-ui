# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## Commands

### Frontend (Nuxt 4 / Vue 3 / Vuetify 4)

```bash
cd frontend
yarn install
yarn dev        # Dev server (sets API_BASE_URL to the staging backend)
yarn build      # Production build
yarn preview    # Preview production build locally
yarn lint       # ESLint
```

The dev script hardcodes `API_BASE_URL=https://philobiblon.cog.berkeley.edu/ui-local/` as the backend.
Yarn 4 (Berry) is required — enable it with `corepack enable`.

### Backend (Spring Boot / Java 21)

```bash
cd backend
./mvnw spring-boot:run   # Run locally (requires env vars)
./mvnw test              # Run tests
./mvnw package           # Build JAR
```

### Full stack (Docker)

```bash
cp .env.template .env    # Configure env vars
docker compose up --build -d
docker compose stop
docker compose down -v   # Remove everything including volumes
```

## Architecture

Two modules behind an nginx reverse proxy:

- **Frontend** (`frontend/`) — Nuxt 4 SPA (SSR disabled), Vue 3 + Vuetify 4 + Pinia. Talks only to the backend: Wikibase reads/writes through the `/w/api.php` proxy (writes signed with OAuth; anonymous requests limited to the reads the UI uses), cached search through `/api/search`, and other SPARQL through the `/api/sparql` pass-through. Direct browser calls to FactGrid fail when its reputation check redirects them to a PoW challenge page (no CORS).
- **Backend** (`backend/`) — Spring Boot 4 middleware. Handles OAuth 1.0a with Wikibase, proxies edit requests, and serves search/autocomplete from a DB-backed SPARQL result cache (H2).

### Two-level SPARQL caching

- **Frontend** (`stores/queryCache.js`): Pinia in-memory cache, 2-min TTL, 100 entries max, keyed by query hash.
- **Backend** (`SparqlCacheServiceImpl`): DB-backed (H2) result cache serving `POST /api/search`. Every query is registered in `cached_query` (keyed by SHA-256 of searchVars + query text) and its results materialized as searchable rows in `cached_query_row`; searches run as SQL LIKE + Java re-rank. Cached query texts carry no dimension: they fetch all five UI languages, all three bibliographies and the BITAGAP subgroup membership at once, projecting the reserved `?lang`/`?db`/`?bg` vars; the backend pivots per-language columns (`label_xx`/`search_text_xx`) and collects per-row memberships (`db_groups`, `bitagap_groups`), and the v=2 request's `lang` param picks the column while `group`/`bitagapGroup` filter membership. Cold queries load in background (`indexLoading` flag on the v=2 contract); a query with a top-level `VALUES ?part { … }` block (never projected) is loaded in parts, one sequential upstream request per value, to stay under FactGrid's ~60 s query timeout; loads retry each part with exponential backoff; a nightly cron reloads only the queries FactGrid's RecentChanges made dirty (all of them weekly or when too much changed) and evicts ones unused for 30 days. Inspect via `GET /api/search/cache/status`, seed via `scripts/seed-cache/`. See `docs/backend/caching.md`.

`wikibase-edit` on the frontend is configured to point to the **backend** (`apiBaseUrl`), not Wikibase directly — this ensures all writes go through the OAuth proxy.

### UI configuration via wiki pages

The frontend reads special Wikibase wiki pages to drive UI behaviour. All three are parsed in `frontend/service/wikibase.service.js` and fetched via `getWikibasePage(pageName)`.

- **`Ui_SortedProperties`** — display order of claims per table type, on existing items. Consumed via `getClaimsOrder(table)`.
- **`Ui_SortedProperties_NewItem`** — which claims/qualifiers get pre-filled by default when creating a new item of a given table, and in what order. Consumed via `getClaimsOrderForNewItem(table)`, which delegates to `getClaimsOrder(table, pageName)` with the page name overridden. The page name itself is configurable per environment via the `WIKIBASE_NEW_ITEM_PAGE` build arg (defaults to `Ui_SortedProperties_NewItem`, see below and `nuxt.config.ts`).
- **`Ui_ControlledVocabulary`** — autocomplete queries and default values per field, per table and per bibliography (BETA/BITECA/BITAGAP). Consumed via `getControlledVocabularyConfig(table, bibliography)`.

Both `Ui_SortedProperties` and `Ui_SortedProperties_NewItem` share the same wikitext format, parsed by `parseSortedPropertiesConfig`: one `====<table>====` section per item table, with `* Pxxx` lines listing properties in order and `:: qualifier Pxxx` sub-lines listing that property's qualifier order. `Ui_ControlledVocabulary` uses a different, table-based wikitext format (`==== <table> (...) ====` sections with `| property || bibliographies || default_value || query` rows), parsed by `parseControlledVocabularySections`.

**Implication for new-item defaults:** when a new claim/qualifier needs to appear on item creation for a specific table, the correct place to express that is a `====<table>====` entry in `Ui_SortedProperties_NewItem` (presence and order) — not a hardcoded `if (props.table === 'x') { ... }` branch in `frontend/components/item/Create.vue`. Hardcoding per-table property IDs there bypasses the wiki-driven config, is easy to get wrong during merges (see the P799/P106 gating regression across PRs #475/#476/#478, where per-table `if` guards were dropped during a merge and silently became unconditional for every table), and requires a code deploy instead of a wiki edit for what should be config-only changes.

**Implication for item-creation *semantics*** (which claims are required, the auto-generated label, default claim values, save-time claim injection, aliases): that lives in `frontend/service/item-forms/<table>.js`, one pure-data module per table, driven by a shared engine (`frontend/service/item-forms/engine.js`) — see [`docs/frontend/item-forms.md`](docs/frontend/item-forms.md). `required` is *derived* from the label recipe, never configured separately, so the two can't drift out of sync the way they used to (#527). As with the wiki config above: never add a `props.table === 'x'` conditional to a component for this — extend a table's item-forms module, or the engine's `Source`/module contract if the table needs a genuinely new mechanism.

### Item types

The app handles 8 PhiloBiblon record types, each with a dedicated search page (`pages/search/<type>/query.vue`) and item-view page (`pages/item/[id].vue`): `bibid`, `bioid`, `geoid`, `insid`, `libid`, `manid`, `subid`, `texid`. Item creation uses `pages/item/[table]/create.vue`.

### Frontend service injection

Services are injected as Nuxt plugins and accessed in `<script setup>` via `useNuxtApp()`:
`const { $wikibase, $notification, $sanitize } = useNuxtApp()`. Never call `fetch` directly in components; use the services.

### Backend design

Controllers and services are defined as Java interfaces with implementations in `impl/` subpackages. OAuth tokens are stored in `TimedMap` (request tokens: 5-min TTL; access tokens: 60-min TTL with auto-refresh on access). Backend config is exposed to the frontend via `GET /api/config`.

## Key environment variables

| Variable | Used by |
|---|---|
| `API_BASE_URL` | Frontend build arg — backend base URL, baked into the SPA at build time |
| `BASE_URL` | Frontend build arg — router base path (e.g. `/ui-fg/`), baked into the SPA at build time |
| `WIKIBASE_BASE_URL`, `WIKIBASE_API_URL` | Both |
| `SPARQL_ENDPOINT`, `SPARQL_QUERY_PREFIX` | Both |
| `OAUTH_CONSUMER_KEY`, `OAUTH_CONSUMER_SECRET`, `OAUTH_CALLBACK_URL` | Backend |
| `ALLOWED_ORIGINS` | Backend CORS |

`API_BASE_URL` and `BASE_URL` are Docker build arguments (`ARG`), not runtime environment variables. Setting them on a running container has no effect — they must be passed at image build time.

## CI/CD

Workflows in `.github/workflows/`:

- **`ci.yml`** — triggers on every PR. Runs the backend tests (`./mvnw test`, Java 21) and the frontend lint, tests and build (`yarn lint`, `yarn test`, `yarn generate`, Node 22).
- **`staging.yml`** — triggers on push to `master` or manually (`workflow_dispatch`). Builds both images, pushes to GHCR with tags `main-{sha}` and `main-latest`, deploys via SSH to the staging server (`docker-compose.ui-dev.yml`), cleans up old GHCR versions (keeps 5, never deletes `v*` tags).
- **`production.yml`** — triggers on `v*` tag push or manually. Builds both images, pushes with tags `v1.2.3` and `latest`, deploys via SSH to the production server (`docker-compose.ui-fact.yml`).
- **`staging-deploy-notify.yml`** — after each staging deploy, posts the result on the deployed PR when one is found; see `docs/cicd.md` for the exact cases.
- **`patufet.yml`** / **`patufet-mention.yml`** — autonomous issue → PR → review → fix → e2e flow ([patufet](https://github.com/jmformenti/patufet)). The labels `ready-to-implement` (issue) and `warning` / `fail` (PR) **start agents that push code**, and `pass` (PR) starts a read-only e2e run of the PR's frontend against the staging backend: never add them unless that is the intent. `ready-to-implement` is added only by a human, after approving a plan made with `/plan-issue <n>`. See `docs/cicd.md`.

GHCR image names:
```
ghcr.io/philobiblon/philobiblon-ui-backend
ghcr.io/philobiblon/philobiblon-ui-frontend
```

GitHub Environments (`staging` / `production`) hold the secrets and variables — see `docs/cicd.md` for the full list.

The frontend version (`runtimeConfig.public.version` in `nuxt.config.ts`) is automatically updated at build time: staging gets `{version}-{sha}`, production gets the tag version without the `v` prefix.

## i18n

Translations live in `frontend/lang/` (`en`, `ca`, `es`, `gl`, `pt`). The active locale is stored in a cookie (`language`) and all routes are prefixed with the locale code (e.g. `/ca/search/manid/query`). All user-facing strings must be added to all five locale files. Use `const { t } = useI18n()` in `<script setup>` components.

## Agent skills

### Issue tracker

Issues are tracked as GitHub Issues on `PhiloBiblon/philobiblon-ui`, via the `gh` CLI. External PRs are not pulled into the triage queue. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default canonical label vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: one `CONTEXT.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.