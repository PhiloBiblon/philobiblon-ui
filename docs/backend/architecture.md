# Backend Architecture

This document explains the architecture and structure of the PhiloBiblon UI backend application.

## Technology Stack

- **Spring Boot 4**: Application framework
- **Java 21**: Programming language
- **ScribeJava**: OAuth 1.0a library
- **Spring Data JPA + H2 (file-based)**: persistence for the SPARQL result cache
- **Apache Jena**: SPARQL processing

## Application Structure

```
backend/
└── src/main/java/io/github/philobiblon/backend/
    ├── Application.java          # Main entry point
    ├── config/                    # Configuration classes
    ├── controller/                # REST controllers
    │   ├── ConfigController.java
    │   ├── OAuthController.java
    │   ├── ProxyController.java
    │   ├── SearchController.java
    │   └── impl/                  # Controller implementations
    ├── service/                   # Business logic
    │   ├── WikibaseOAuthService.java
    │   ├── SparqlCacheService.java
    │   ├── QuickSearchService.java
    │   └── impl/                  # Service implementations
    ├── entity/                    # JPA entities (cached_query, cached_query_row, search_item)
    ├── repository/                # Spring Data repositories
    ├── helper/                    # Utility classes
    │   ├── TimedMap.java          # Token expiration map
    │   └── QueryHasher.java       # SHA-256 cache keys
    ├── representation/            # DTOs
    │   ├── AccessToken.java
    │   ├── RequestToken.java
    │   ├── SearchResponse.java
    │   └── CacheStatusResponse.java
    └── error/                     # Exception handling
        └── WikibaseException.java
```

## Design Patterns

### 1. Controller-Service Pattern

Controllers handle HTTP requests, services contain business logic.

```java
@RestController
@RequestMapping("/api/oauth")
public class OAuthControllerImpl implements OAuthController {
    
    @Autowired
    private WikibaseOAuthService oauthService;
    
    @GetMapping("/request-token")
    public RequestToken getRequestToken() {
        return oauthService.getRequestToken();
    }
}
```

### 2. Interface-Implementation Separation

Controllers and services are defined as interfaces, implemented separately.

**Why?**
- Easier testing (mock interfaces)
- Clear contracts
- Flexibility to swap implementations

```java
// Interface
public interface WikibaseOAuthService {
    RequestToken getRequestToken();
    AccessToken getAccessToken(String token, String verifier);
}

// Implementation
@Service
public class WikibaseOAuthServiceImpl implements WikibaseOAuthService {
    // Implementation details
}
```

### 3. Dependency Injection

Spring manages object creation and wiring.

```java
@Service
public class WikibaseOAuthServiceImpl {
    
    private final OAuth10aService service;
    
    @Autowired
    public WikibaseOAuthServiceImpl(
        @Value("${oauth.consumerKey}") String consumerKey,
        @Value("${oauth.consumerSecret}") String consumerSecret
    ) {
        this.service = new ServiceBuilder(consumerKey)
            .apiSecret(consumerSecret)
            .build(new MediaWikiApi(...));
    }
}
```

## Key Components

### Application.java

The main entry point:

```java
@SpringBootApplication
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}
```

`@SpringBootApplication` combines:
- `@Configuration`: Defines beans
- `@EnableAutoConfiguration`: Auto-configures based on classpath
- `@ComponentScan`: Scans for components

### Controllers

#### ConfigController

Exposes backend configuration to the frontend.

```java
@GetMapping("/")
public Map<String, String> getConfig() {
    return Map.of(
        "wikibaseBaseUrl", wikibaseBaseUrl,
        "wikibaseApiUrl", wikibaseApiUrl,
        "sparqlEndpoint", sparqlEndpoint,
        // ...
    );
}
```

**Why?** Frontend needs to know Wikibase URLs for direct API calls (read operations).

#### OAuthController

Handles OAuth 1.0a flow.

**Endpoints**:
- `GET /api/oauth/request-token`: Initiates login
- `GET /api/oauth/access-token`: Exchanges verifier for token
- `GET /api/oauth/username`: Retrieves username

#### SparqlController

Pass-through to the SPARQL endpoint for queries that are not served by the DB cache (result grids, counts, related items). The browser never calls the endpoint directly, because FactGrid's reputation check can redirect it to a challenge page without CORS headers.

```java
@PostMapping(consumes = "application/x-www-form-urlencoded", produces = "application/json")
String query(@RequestParam String query);
```

`SparqlProxyServiceImpl` POSTs the query to `sparql.endpoint` over HTTP/1.1 with an identifying `User-Agent` and returns the JSON body as-is. Redirects are not followed, so FactGrid's reputation challenge (a `302` to `/rep-pow-challenge`) is logged and answered as `502`. Requests that get no answer within `sparql.proxy.timeoutSeconds` (default 45, kept below nginx's 60 s `proxy_read_timeout`), other 5xx, unreachable endpoints and responses larger than `sparql.proxy.maxResponseBytes` (default 10 MB) are also `502`; only 400, 413 and 414 from the endpoint (the query itself is at fault) pass through with the same status, while 401/403/429 and other 4xx describe how the endpoint sees the backend and are answered `502`. The endpoint's body is logged, never returned. Nothing is cached on the backend; the frontend keeps its own 2-minute cache.

Before anything is sent upstream, the query goes through `SparqlQueryValidator` (shared with `/api/search` registration). It is parsed with the prefixes Blazegraph declares on its own (`wikibase`, `bd`, `xsd`, `rdf`, `rdfs`, `owl`, `schema`, `skos`) pre-declared, because frontend queries use some of them (`wikibase:label`, `bd:serviceParam`, `xsd:` casts) without a `PREFIX` line; the deployed `SPARQL_QUERY_PREFIX` does not declare them. This only affects parsing: the query sent upstream is never modified. It is rejected with `400` when:

- it does not parse (`Invalid SPARQL query: …`, which also covers SPARQL Update and undeclared prefixes);
- it is not a `SELECT` or `ASK` (`Only SELECT and ASK queries are allowed`);
- it uses a `SERVICE` other than `wikibase:label` (`SERVICE <iri> is not allowed`). The check walks the compiled algebra, so subqueries, nested `SERVICE` blocks and `EXISTS` patterns in expressions are covered too.

There is no length cap: the concurrency cap and Tomcat's 2 MB form limit already bound size.

Valid queries then take one of `sparql.proxy.maxConcurrent` upstream slots (default 16, fair semaphore). When all slots are busy the request waits up to `sparql.proxy.queueTimeoutSeconds` (default 10), then gets `503` (`SPARQL proxy busy`, logged as WARN). A rejected query never waits in the queue. The slot is released on every outcome. Queuing rather than rejecting at once matters because an item page fires about 30–35 queries at once (with 8 slots, staging logs showed the last ones of a page queued for about 2 s; 16 resolves a page in 2–3 rounds) and the frontend turns errors into empty data. `queueTimeoutSeconds + timeoutSeconds` (10 + 45 = 55 s) must stay below nginx's 60 s `proxy_read_timeout`.

Each proxied query logs one INFO line with the outcome, the upstream time and the time spent waiting for a slot, never the query text, e.g. `SPARQL proxy: 200 in 312 ms (queued 0 ms)` or `SPARQL proxy: 502 (SPARQL endpoint timed out) in 45003 ms (queued 0 ms)`.

#### ProxyController

Proxies Wikibase API requests (`/w/api.php` only, `GET` and `POST`), signing them with OAuth when the request carries a session. Without a session, only the read actions the UI uses are forwarded; see [Security](security.md#anonymous-requests).

```java
@RequestMapping(value = "/w/api.php", method = {RequestMethod.GET, RequestMethod.POST})
String redirectToWikibase(HttpServletRequest request, @RequestBody(required = false) String body);
```

### Services

#### WikibaseOAuthServiceImpl

Core OAuth logic using ScribeJava.

**Key Features**:
1. **Token Management**: Stores request and access tokens in `TimedMap`
2. **Request Signing**: Signs outgoing requests with OAuth signature
3. **Proxy Logic**: Forwards requests to Wikibase

**Token Storage**:

```java
private final TimedMap<String, OAuth1RequestToken> requestTokens = 
    new TimedMap<>(5, TimeUnit.MINUTES);
    
private final TimedMap<String, OAuth1AccessToken> accessTokens = 
    new TimedMap<>(60, TimeUnit.MINUTES, true);
```

- Request tokens: 5-minute TTL
- Access tokens: 60-minute TTL with auto-refresh on access

#### SparqlCacheServiceImpl

Serves `POST /api/search` from a DB-backed materialized cache: each query is registered
in `cached_query` and its results stored as searchable rows in `cached_query_row`;
searches run as SQL LIKE + Java re-rank, cold queries load in the background with
retries, and a nightly cron refreshes every registered query. See
[caching.md](caching.md) for the full design.

### Helper Classes

#### TimedMap

A custom map with automatic expiration.

```java
public class TimedMap<K, V> {
    private final Map<K, Entry<V>> map = new ConcurrentHashMap<>();
    private final long ttl;
    private final TimeUnit unit;
    
    public void put(K key, V value) {
        map.put(key, new Entry<>(value, System.currentTimeMillis()));
    }
    
    public V get(K key) {
        Entry<V> entry = map.get(key);
        if (entry != null && !entry.isExpired(ttl, unit)) {
            return entry.value;
        }
        map.remove(key);
        return null;
    }
}
```

`TimedMap` is used for OAuth tokens, which need custom expiration logic and manual cleanup.

### DTOs (Data Transfer Objects)

#### RequestToken

```java
public record RequestToken(String token, String authorizationUrl) {}
```

Returned by `/api/oauth/request-token`.

#### AccessToken

```java
public record AccessToken(String token, String tokenSecret) {}
```

Returned by `/api/oauth/access-token`.

#### CacheStatusResponse

State of the DB-backed SPARQL cache (totals plus per-query generation, row count,
last refresh/access and last error). Returned by `/api/search/cache/status`.

## Configuration

### application.properties

Maps environment variables to Spring properties:

```properties
# OAuth
oauth.consumerKey=${OAUTH_CONSUMER_KEY}
oauth.consumerSecret=${OAUTH_CONSUMER_SECRET}
oauth.callbackUrl=${OAUTH_CALLBACK_URL}

# Wikibase
wikibase.baseUrl=${WIKIBASE_BASE_URL}
wikibase.apiUrl=${WIKIBASE_API_URL}

# SPARQL
sparql.endpoint=${SPARQL_ENDPOINT}
sparql.proxy.maxConcurrent=${SPARQL_PROXY_MAX_CONCURRENT:16}
sparql.proxy.queueTimeoutSeconds=${SPARQL_PROXY_QUEUE_TIMEOUT_SECONDS:10}

# CORS
allowed.origins=${ALLOWED_ORIGINS}

# SPARQL result cache (see caching.md for the search.cache.* / search.index.* properties)
spring.datasource.url=jdbc:h2:file:${SEARCH_DB_PATH:./data/searchcache}
```

### CORS Configuration

```java
@CrossOrigin(origins = "${allowed.origins}")
```

Applied to all controllers to allow frontend access.

## Request Flow

### 1. OAuth Login

```
Frontend                Backend                 Wikibase
   |                       |                        |
   |--GET /request-token-->|                        |
   |                       |--getRequestToken()---->|
   |                       |<----requestToken-------|
   |<--{token, authUrl}----|                        |
   |                       |                        |
   |--redirect to authUrl-------------------------->|
   |                       |                        |
   |<--redirect with verifier-----------------------|
   |                       |                        |
   |--GET /access-token--->|                        |
   |   + verifier          |--getAccessToken()----->|
   |                       |<----accessToken--------|
   |<--{token, secret}-----|                        |
```

### 2. Proxied Edit Request

```
Frontend                Backend                 Wikibase
   |                       |                        |
   |--POST /w/api.php----->|                        |
   |  + OAuth header       |                        |
   |                       |--extract token-------->|
   |                       |  from header           |
   |                       |                        |
   |                       |--sign request--------->|
   |                       |  with token+secret     |
   |                       |                        |
   |                       |--forward request------>|
   |                       |                        |
   |                       |<--response-------------|
   |<--response------------|                        |
```

### 3. Cached Search Query

```
Frontend                Backend                     SPARQL Endpoint
   |                       |                            |
   |--POST /api/search---->|                            |
   |  (v=2, sparqlQuery,q) |--lookup cached_query------>|
   |                       |                            |
   |                       |--[unknown query]           |
   |                       |  register + background---->|
   |<--{indexLoading:true}-|  load (retries)            |
   |                       |                            |
   |  ...retry later...    |<--results, stored as rows--|
   |                       |                            |
   |--POST /api/search---->|                            |
   |                       |--SQL LIKE + re-rank        |
   |<--{results:[...]}-----|  from cached_query_row     |
```

## Error Handling

### Global Exception Handler

```java
@ControllerAdvice
public class GlobalExceptionHandler {
    
    @ExceptionHandler(WikibaseException.class)
    public ResponseEntity<ErrorResponse> handleWikibaseException(
        WikibaseException ex
    ) {
        return ResponseEntity
            .status(HttpStatus.UNAUTHORIZED)
            .body(new ErrorResponse(ex.getMessage()));
    }
}
```

### Custom Exceptions

```java
public class WikibaseException extends RuntimeException {
    public WikibaseException(String message) {
        super(message);
    }
}
```

Thrown when:
- OAuth token is missing or expired
- Wikibase API returns an error

## Logging

Configured in `application.properties`:

```properties
logging.level.io.github.philobiblon=INFO
logging.level.org.springframework.web=DEBUG
```

**Log Levels**:
- `TRACE`: Very detailed
- `DEBUG`: Detailed
- `INFO`: General information
- `WARN`: Warnings
- `ERROR`: Errors

## Performance Considerations

### 1. Caching

- **SPARQL queries**: DB-backed result cache (H2, materialized rows — see [caching.md](caching.md))
- **OAuth tokens**: TimedMap (in-memory with expiration)

### 2. Connection Pooling

Spring Boot auto-configures connection pooling for HTTP clients.

### 3. Async Processing

For long-running operations, use `@Async`:

```java
@Async
public CompletableFuture<String> longRunningTask() {
    // ...
}
```

## Next Steps

- [Security](security.md) - Deep dive into OAuth and proxying
- [Caching](caching.md) - Understand caching strategies
- [Setup](setup.md) - Get the backend running locally
