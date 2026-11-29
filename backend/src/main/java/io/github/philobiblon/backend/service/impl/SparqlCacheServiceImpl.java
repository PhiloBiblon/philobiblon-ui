package io.github.philobiblon.backend.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.philobiblon.backend.entity.CachedQuery;
import io.github.philobiblon.backend.entity.CachedQueryRow;
import io.github.philobiblon.backend.helper.CacheBitagapGroup;
import io.github.philobiblon.backend.helper.CacheDb;
import io.github.philobiblon.backend.helper.CacheLang;
import io.github.philobiblon.backend.helper.QueryHasher;
import io.github.philobiblon.backend.helper.SparqlQueryPartitioner;
import io.github.philobiblon.backend.helper.SparqlQueryValidator;
import io.github.philobiblon.backend.entity.CacheRefreshState;
import io.github.philobiblon.backend.repository.CachedQueryRepository;
import io.github.philobiblon.backend.repository.CachedQueryRowRepository;
import io.github.philobiblon.backend.representation.CacheStatusResponse;
import io.github.philobiblon.backend.representation.Option;
import io.github.philobiblon.backend.representation.SearchResponse;
import io.github.philobiblon.backend.service.CacheChangeTracker;
import io.github.philobiblon.backend.service.SparqlCacheService;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.apache.jena.query.Query;
import org.apache.jena.query.QueryExecution;
import org.apache.jena.query.QueryFactory;
import org.apache.jena.query.QuerySolution;
import org.apache.jena.query.ResultSet;
import org.apache.jena.query.ResultSetFactory;
import org.apache.jena.query.ResultSetRewindable;
import org.apache.jena.rdf.model.RDFNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.LongAdder;
import java.util.stream.Collectors;

@Service
public class SparqlCacheServiceImpl implements SparqlCacheService {

    private static final Logger logger = LoggerFactory.getLogger(SparqlCacheServiceImpl.class);

    private static final String LABEL_VAR = "label";
    private static final String LANG_VAR = "lang";
    /**
     * Database-group membership var of a db-aware query: its values (pbid prefixes) are
     * collected per row into db_groups instead of being treated as plain row values.
     */
    private static final String DB_VAR = "db";
    /**
     * BITAGAP subgroup membership var of a bg-aware query: its values (ORIG/CARTAS, derived
     * from related subject labels) are collected per row into bitagap_groups.
     */
    private static final String BG_VAR = "bg";
    /**
     * Load-partition var: a top-level VALUES ?part { ... } block (2+ rows, never projected) makes
     * the loader send the query once per value and pivot every part into one generation (see
     * {@link SparqlQueryPartitioner}). It never reaches the pivot. Values padded with a space on
     * each side (" bibid ") also name a source table, like the pbid pattern does.
     */
    private static final String PART_VAR = SparqlQueryPartitioner.PART_VAR;
    private static final String ALIASES_VAR = "aliases";
    private static final String DESC_VAR = "desc";
    /**
     * Result vars carrying language-tagged values in a lang-aware query (one projecting ?lang):
     * they are pivoted into per-language columns/payload keys instead of being treated as
     * plain row values. Order defines payload key order.
     */
    private static final List<String> PER_LANG_VARS = List.of(LABEL_VAR, ALIASES_VAR, DESC_VAR);
    /** Payload keys holding pivoted per-language values ({@code label_en}, {@code desc_ca}, ...). */
    private static final Set<String> PER_LANG_KEYS = PER_LANG_VARS.stream()
            .flatMap(var -> Arrays.stream(CacheLang.values()).map(lang -> var + "_" + lang.getCode()))
            .collect(Collectors.toUnmodifiableSet());
    private static final Pattern SOURCE_TABLE_PATTERN = Pattern.compile("\\(\\.\\*\\) (\\w+) ");
    private static final Pattern PART_BLOCK_PATTERN = Pattern.compile(
            "VALUES\\s+\\?" + PART_VAR + "\\s*\\{([^}]*)}", Pattern.CASE_INSENSITIVE);
    private static final Pattern PART_TABLE_PATTERN = Pattern.compile("\" (\\w+) \"");
    private static final List<String> ITEM_VARS = List.of("item", "target_item", "analytic_item");
    private static final String DEFAULT_SEARCH_VARS = LABEL_VAR;
    private static final int LABEL_MAX_LENGTH = 1000;
    private static final int SEARCH_TEXT_MAX_LENGTH = 10000;
    private static final int MAX_SEARCH_WORDS = 5;
    private static final int LAST_ERROR_MAX_LENGTH = 2000;
    private static final long TOUCH_THROTTLE_MILLIS = TimeUnit.HOURS.toMillis(1);

    @Value("${sparql.endpoint}")
    private String sparqlEndpoint;
    @Value("${search.cache.candidateLimit:1000}")
    int candidateLimit;
    @Value("${search.cache.maxResultLimit:300}")
    int maxResultLimit;
    @Value("${search.cache.loadConcurrency:2}")
    private int loadConcurrency;
    @Value("${search.cache.evictAfterDays:30}")
    private int evictAfterDays;
    @Value("${search.cache.dbFilePath}")
    String dbFilePath;
    @Value("${search.index.retry.maxAttempts:3}")
    int retryMaxAttempts;
    @Value("${search.index.retry.initialBackoffMs:5000}")
    long retryInitialBackoffMs;
    @Value("${search.index.retry.backoffMultiplier:3}")
    double retryBackoffMultiplier;
    /** Every registered query is replayed against the endpoint by the refresh, so their number is bounded. */
    @Value("${search.cache.maxRegisteredQueries:500}")
    int maxRegisteredQueries = 500;

    private final CachedQueryRepository queryRepository;
    private final CachedQueryRowRepository rowRepository;
    private final CacheChangeTracker changeTracker;
    private final SparqlQueryValidator queryValidator;
    private final SparqlQueryPartitioner partitioner;
    private final ObjectMapper objectMapper = new ObjectMapper();

    /** Pivot capabilities of a registered query, mirrored from cached_query for the warm path. */
    private record QueryTraits(boolean langAware, boolean dbAware, boolean bgAware) {
    }

    private final Map<String, Long> generationByHash = new ConcurrentHashMap<>();
    private final Map<String, QueryTraits> traitsByHash = new ConcurrentHashMap<>();
    private final Map<String, CompletableFuture<Boolean>> inFlight = new ConcurrentHashMap<>();
    private final Map<String, Long> lastTouchMillis = new ConcurrentHashMap<>();
    /** Usage increments not yet persisted (throttled with lastTouchMillis); flushed in full before the nightly refresh. */
    private final Map<String, LongAdder> pendingUsage = new ConcurrentHashMap<>();
    private final AtomicBoolean refreshing = new AtomicBoolean(false);
    private ExecutorService loadExecutor;
    private final HttpClient http1Client = HttpClient.newBuilder()
            .version(HttpClient.Version.HTTP_1_1)
            .connectTimeout(Duration.ofSeconds(30))
            .build();

    @Autowired
    public SparqlCacheServiceImpl(CachedQueryRepository queryRepository, CachedQueryRowRepository rowRepository,
                                  CacheChangeTracker changeTracker, SparqlQueryValidator queryValidator,
                                  SparqlQueryPartitioner partitioner) {
        this.queryRepository = queryRepository;
        this.rowRepository = rowRepository;
        this.changeTracker = changeTracker;
        this.queryValidator = queryValidator;
        this.partitioner = partitioner;
    }

    SparqlCacheServiceImpl(CachedQueryRepository queryRepository, CachedQueryRowRepository rowRepository,
                           CacheChangeTracker changeTracker) {
        this(queryRepository, rowRepository, changeTracker, new SparqlQueryValidator(), new SparqlQueryPartitioner());
    }

    /** Without change detection: the nightly refresh is unavailable (searches and loads work as usual). */
    SparqlCacheServiceImpl(CachedQueryRepository queryRepository, CachedQueryRowRepository rowRepository) {
        this(queryRepository, rowRepository, null);
    }

    @PostConstruct
    void init() {
        loadExecutor = Executors.newFixedThreadPool(Math.max(1, loadConcurrency), runnable -> {
            Thread thread = new Thread(runnable, "sparql-cache-loader");
            thread.setDaemon(true);
            return thread;
        });
        for (CachedQuery cq : queryRepository.findAll()) {
            // Blank too: a query whose tables a newer derivation can find (e.g. from VALUES ?part) gets them.
            if (cq.getSourceTables() == null || cq.getSourceTables().isBlank()) {
                String derived = deriveSourceTables(cq.getSparqlText());
                if (!derived.equals(cq.getSourceTables())) {
                    cq.setSourceTables(derived);
                    queryRepository.save(cq);
                }
            }
            generationByHash.put(cq.getQueryHash(), cq.getGeneration());
            traitsByHash.put(cq.getQueryHash(), new QueryTraits(cq.isLangAware(), cq.isDbAware(), cq.isBgAware()));
        }
        logger.info("SPARQL cache initialized with {} registered queries", generationByHash.size());
    }

    @PreDestroy
    void shutdown() {
        if (loadExecutor != null) {
            loadExecutor.shutdownNow();
        }
    }

    /** Cleans up crash/eviction leftovers and resumes never-loaded queries, without blocking startup. */
    @EventListener(ApplicationReadyEvent.class)
    void loadOnStartup() {
        Thread thread = new Thread(() -> {
            int orphans = rowRepository.deleteOrphans();
            if (orphans > 0) {
                logger.info("SPARQL cache: removed {} orphan rows", orphans);
            }
            generationByHash.forEach((hash, generation) -> {
                if (generation == 0L) {
                    scheduleLoad(hash);
                }
            });
        }, "sparql-cache-startup");
        thread.setDaemon(true);
        thread.start();
    }

    @Override
    public SearchResponse search(String sparqlQuery, String q, String searchVars, String hint, Integer limit,
                                 String lang, String group, String bitagapGroup) {
        CacheLang requestedLang = parseLang(lang);
        CacheDb requestedDb = parseDb(group);
        CacheBitagapGroup requestedBg = parseBg(bitagapGroup);
        String vars = normalizeSearchVars(searchVars);
        String queryHash = QueryHasher.hash(vars, sparqlQuery);
        long generation = ensureRegistered(queryHash, sparqlQuery, vars, hint);
        if (generation == 0L) {
            scheduleLoad(queryHash);
            return new SearchResponse(true, List.of());
        }
        touch(queryHash);
        return new SearchResponse(false,
                searchRows(queryHash, generation, q, effectiveLimit(limit),
                        effectiveLang(queryHash, requestedLang), effectiveDb(queryHash, requestedDb),
                        effectiveBg(queryHash, requestedBg)));
    }

    private static CacheLang parseLang(String lang) {
        try {
            return CacheLang.from(lang);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    private static CacheDb parseDb(String group) {
        try {
            return CacheDb.from(group);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    private static CacheBitagapGroup parseBg(String bitagapGroup) {
        try {
            return CacheBitagapGroup.from(bitagapGroup);
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, e.getMessage(), e);
        }
    }

    /** Lang-aware queries always search a language column (default en); legacy queries ignore lang. */
    private CacheLang effectiveLang(String queryHash, CacheLang requested) {
        QueryTraits traits = traitsByHash.get(queryHash);
        if (traits == null || !traits.langAware()) {
            return null;
        }
        return requested != null ? requested : CacheLang.EN;
    }

    /** Db-aware queries filter rows by group membership; the param is ignored for legacy queries. */
    private CacheDb effectiveDb(String queryHash, CacheDb requested) {
        QueryTraits traits = traitsByHash.get(queryHash);
        if (traits == null || !traits.dbAware()) {
            return null;
        }
        return requested;
    }

    /** Bg-aware queries filter rows by BITAGAP subgroup membership; ignored otherwise. */
    private CacheBitagapGroup effectiveBg(String queryHash, CacheBitagapGroup requested) {
        QueryTraits traits = traitsByHash.get(queryHash);
        if (traits == null || !traits.bgAware()) {
            return null;
        }
        return requested;
    }

    @Override
    @Scheduled(cron = "${search.index.refreshCron:0 0 3 * * *}")
    public void refreshAll() {
        if (!refreshing.compareAndSet(false, true)) {
            logger.info("SPARQL cache refresh already in progress, skipping");
            return;
        }
        long startedAt = System.currentTimeMillis();
        try {
            flushPendingUsage();
            int evicted = evictUnused();

            Instant cycleStart = Instant.now();
            CacheChangeTracker.Detection detection = changeTracker.detect(cycleStart);
            boolean full = detection.mode() == CacheChangeTracker.Mode.FULL_REFRESH;

            List<String> hashes = new ArrayList<>();
            int skipped = 0;
            int dirtyCount = 0;
            for (CachedQuery cq : queryRepository.findAll()) {
                if (cq.isDirty()) {
                    dirtyCount++;
                }
                if (full || mustReload(cq, detection.mode())) {
                    hashes.add(cq.getQueryHash());
                } else {
                    skipped++;
                }
            }

            int succeeded = 0;
            List<String> failedHashes = new ArrayList<>();
            for (String hash : hashes) {
                // Sequential on purpose: the nightly refresh should not hammer the SPARQL endpoint.
                if (Boolean.TRUE.equals(scheduleLoad(hash).join())) {
                    succeeded++;
                } else {
                    failedHashes.add(hash);
                }
            }
            int failed = failedHashes.size();
            if (full) {
                if (!failedHashes.isEmpty()) {
                    // Keep them retried every night until one load succeeds.
                    queryRepository.markDirtyByHashes(failedHashes);
                }
                changeTracker.recordFullRefresh(cycleStart);
            }
            long elapsedMs = System.currentTimeMillis() - startedAt;
            long dbFileSizeMb = currentDbFileSizeBytes() / (1024 * 1024);
            String mode = switch (detection.mode()) {
                case FULL_REFRESH -> "full";
                case MARKED -> "changes";
                case UNAVAILABLE -> "detection-unavailable";
            };
            String summary = "SPARQL cache refresh ({}) finished in {} ms: {} changed items, {} dirty queries, "
                    + "{} queries succeeded, {} failed, {} skipped (unchanged), {} evicted, db file size {} MB";
            if (failed == 0) {
                logger.info(summary, mode, elapsedMs, detection.changedItems(), dirtyCount, succeeded, failed, skipped,
                        evicted, dbFileSizeMb);
            } else {
                logger.warn(summary, mode, elapsedMs, detection.changedItems(), dirtyCount, succeeded, failed, skipped,
                        evicted, dbFileSizeMb);
            }
        } finally {
            refreshing.set(false);
        }
    }

    /**
     * Reload decision outside a full refresh. Dirty and never-loaded queries always reload; queries
     * with unknown source tables are treated as dirty whenever change detection ran, but not while it is
     * unavailable (nothing new was learned that night).
     */
    private static boolean mustReload(CachedQuery cq, CacheChangeTracker.Mode mode) {
        if (cq.isDirty() || cq.getGeneration() == 0L) {
            return true;
        }
        return mode == CacheChangeTracker.Mode.MARKED
                && (cq.getSourceTables() == null || cq.getSourceTables().isBlank());
    }

    /**
     * Tables a query walks, as padded tokens (" manid copid "): every {@code '(.*) <table> '} pbid
     * pattern in its text, every {@code " <table> "} value of a {@code VALUES ?part} block (the
     * partitioned global query), plus copid when the text mentions {@code "copid"}. Empty when none
     * is found. Part values without that padding (e.g. {@code "BETA "}) are not tables.
     */
    static String deriveSourceTables(String sparqlText) {
        Set<String> tables = new LinkedHashSet<>();
        if (sparqlText != null) {
            Matcher matcher = SOURCE_TABLE_PATTERN.matcher(sparqlText);
            while (matcher.find()) {
                tables.add(matcher.group(1));
            }
            Matcher block = PART_BLOCK_PATTERN.matcher(sparqlText);
            while (block.find()) {
                Matcher value = PART_TABLE_PATTERN.matcher(block.group(1));
                while (value.find()) {
                    tables.add(value.group(1));
                }
            }
            if (sparqlText.contains("\"copid\"")) {
                tables.add("copid");
            }
        }
        return tables.isEmpty() ? "" : membershipToken(tables, table -> table);
    }

    @Override
    public CacheStatusResponse status() {
        Map<String, Long> rowCounts = new LinkedHashMap<>();
        for (Object[] row : rowRepository.countByQueryAndGeneration()) {
            rowCounts.put(row[0] + ":" + row[1], (Long) row[2]);
        }

        CacheStatusResponse response = new CacheStatusResponse();
        response.queries = new ArrayList<>();
        for (CachedQuery cq : queryRepository.findAll()) {
            CacheStatusResponse.QueryStatus status = new CacheStatusResponse.QueryStatus();
            status.queryHash = cq.getQueryHash();
            status.hint = cq.getLabelHint();
            status.snippet = snippet(cq.getSparqlText());
            status.searchVars = cq.getSearchVars();
            status.generation = cq.getGeneration();
            status.rowCount = rowCounts.getOrDefault(cq.getQueryHash() + ":" + cq.getGeneration(), 0L);
            status.createdAt = cq.getCreatedAt();
            status.lastRefreshed = cq.getLastRefreshedAt();
            status.lastAccessed = cq.getLastAccessedAt();
            status.lastError = cq.getLastError();
            status.loading = inFlight.containsKey(cq.getQueryHash());
            status.langAware = cq.isLangAware();
            status.dbAware = cq.isDbAware();
            status.bgAware = cq.isBgAware();
            status.dirty = cq.isDirty();
            status.sourceTables = cq.getSourceTables() == null ? null : cq.getSourceTables().trim();
            status.usageTotal = cq.getUsageTotal();
            response.queries.add(status);
            response.totalRows += status.rowCount;
            if (status.generation == 0L) {
                response.loadingCount++;
            }
            if (status.lastError != null) {
                response.failedCount++;
            }
        }
        if (changeTracker != null) {
            CacheRefreshState state = changeTracker.currentState();
            response.lastChangePollAt = state.getLastChangePollAt();
            response.lastFullRefreshAt = state.getLastFullRefreshAt();
            response.lastChangeDetectionError = state.getLastChangeDetectionError();
            response.lastChangeDetectionErrorAt = state.getLastChangeDetectionErrorAt();
        }
        response.totalQueries = response.queries.size();
        response.dbFileSizeBytes = currentDbFileSizeBytes();
        return response;
    }

    /**
     * Size of the H2 MVStore file on disk. Cheap way to notice, over time, whether the
     * generation-swap delete/insert churn is outgrowing H2's default background compaction
     * (AUTO_COMPACT_FILL_RATE) — not a signal that triggers any action by itself.
     */
    long currentDbFileSizeBytes() {
        try {
            return Files.size(Path.of(dbFilePath + ".mv.db"));
        } catch (IOException e) {
            return 0L;
        }
    }

    /**
     * Returns the query's current generation, registering it first if unknown.
     * computeIfAbsent makes the check-then-register atomic per hash: two concurrent
     * first-time requests for the same never-before-seen query would otherwise both pass
     * the "not registered" check and both insert, wastefully double-registering it.
     */
    private long ensureRegistered(String queryHash, String sparqlQuery, String searchVars, String hint) {
        return generationByHash.computeIfAbsent(queryHash, hash -> {
            Optional<CachedQuery> existing = queryRepository.findById(hash);
            if (existing.isPresent()) {
                traitsByHash.put(hash, new QueryTraits(existing.get().isLangAware(), existing.get().isDbAware(),
                        existing.get().isBgAware()));
                return existing.get().getGeneration();
            }
            // Parse errors and disallowed query shapes are not transient: reject them (400) before persisting
            // so the registry never accumulates queries that every retry, startup and nightly refresh would fail on.
            // Throwing inside computeIfAbsent leaves no mapping.
            List<String> resultVars = queryValidator.validate(sparqlQuery).getResultVars();
            QueryTraits traits = new QueryTraits(resultVars.contains(LANG_VAR), resultVars.contains(DB_VAR),
                    resultVars.contains(BG_VAR));
            // Counts every cached_query row, failed ones included: the refresh replays them all.
            long registeredCount = queryRepository.count();
            if (registeredCount >= maxRegisteredQueries) {
                logger.warn("SPARQL cache: refusing new query (hint: {}): {} queries registered, limit {}",
                        hint, registeredCount, maxRegisteredQueries);
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Search cache is full");
            }
            CachedQuery registered = new CachedQuery(hash, sparqlQuery, searchVars, truncate(hint, 255), Instant.now(),
                    traits.langAware(), traits.dbAware(), traits.bgAware());
            registered.setSourceTables(deriveSourceTables(sparqlQuery));
            queryRepository.save(registered);
            traitsByHash.put(hash, traits);
            logger.info("SPARQL cache: registered new query {} (hint: {})", hash, hint);
            return 0L;
        });
    }

    /** Single-flight: concurrent requests for the same query share one load. */
    CompletableFuture<Boolean> scheduleLoad(String queryHash) {
        return inFlight.computeIfAbsent(queryHash, hash -> {
            CompletableFuture<Boolean> future = CompletableFuture.supplyAsync(() -> loadQueryWithRetry(hash), loadExecutor);
            future.whenComplete((ok, error) -> inFlight.remove(hash));
            return future;
        });
    }

    /**
     * Loads a query's rows; each upstream part is retried on its own (see {@link #executePartWithRetry}).
     * Returns false if a part exhausts its attempts: nothing is saved and the previous generation stays.
     */
    boolean loadQueryWithRetry(String queryHash) {
        try {
            return loadQuery(queryHash);
        } catch (Exception e) {
            long previous = generationByHash.getOrDefault(queryHash, 0L);
            if (e instanceof PartLoadException partError && partError.partCount > 1) {
                logger.error("SPARQL cache: giving up loading query {} at part {}/{} after {} attempts; "
                                + "keeping previous generation {}", queryHash, partError.partIndex, partError.partCount,
                        retryMaxAttempts, previous, e.getCause());
            } else if (e instanceof PartLoadException) {
                logger.error("SPARQL cache: giving up loading query {} after {} attempts; keeping previous generation {}",
                        queryHash, retryMaxAttempts, previous, e.getCause());
            } else {
                // Only upstream requests are retried; anything else (e.g. saving the rows) fails at once.
                logger.error("SPARQL cache: failed loading query {} (not retried); keeping previous generation {}",
                        queryHash, previous, e);
            }
            recordError(queryHash, e);
            return false;
        }
    }

    /** Executes the query and swaps in a new generation of rows. Returns false if the query was evicted meanwhile. */
    boolean loadQuery(String queryHash) {
        CachedQuery cq = queryRepository.findById(queryHash).orElse(null);
        if (cq == null) {
            logger.warn("SPARQL cache: query {} no longer registered, skipping load", queryHash);
            return false;
        }
        long newGeneration = System.currentTimeMillis();
        List<CachedQueryRow> rows = fetchRows(cq, newGeneration);

        if (rows.isEmpty() && cq.getGeneration() > 0L) {
            logger.warn("SPARQL cache: query {} produced no rows; keeping previous generation {}",
                    queryHash, cq.getGeneration());
            // dirty stays set (if it was) so the query is retried the next night.
            return true;
        }
        rowRepository.saveAll(rows);
        cq.setGeneration(newGeneration);
        cq.setLastRefreshedAt(Instant.now());
        cq.setLastError(null);
        cq.setDirty(false);
        queryRepository.save(cq);
        generationByHash.put(queryHash, newGeneration);
        long removed = rowRepository.deleteByQueryHashAndGenerationNot(queryHash, newGeneration);
        logger.info("SPARQL cache: loaded query {}: {} rows, generation {}, {} stale rows removed",
                queryHash, rows.size(), newGeneration, removed);
        return true;
    }

    /**
     * Executes the query against the SPARQL endpoint, one part at a time when it declares a
     * {@code VALUES ?part} block, and decomposes every part's solutions into one set of rows.
     * Parts run sequentially (one request of ours upstream at a time) and feed a single row builder,
     * so an item whose bindings span parts still becomes one pivoted row.
     */
    List<CachedQueryRow> fetchRows(CachedQuery cq, long newGeneration) {
        List<String> parts = partitioner.partition(cq.getSparqlText());
        RowBuilder builder = new RowBuilder(splitSearchVars(cq.getSearchVars()), cq.getQueryHash(), newGeneration);
        for (int i = 0; i < parts.size(); i++) {
            long startedAt = System.currentTimeMillis();
            ResultSetRewindable resultSet = executePartWithRetry(cq.getQueryHash(), parts.get(i), i + 1, parts.size());
            if (parts.size() > 1) {
                logger.info("SPARQL cache: query {} part {}/{}: {} solutions in {} ms", cq.getQueryHash(), i + 1,
                        parts.size(), resultSet.size(), System.currentTimeMillis() - startedAt);
            }
            builder.accept(resultSet);
        }
        return builder.build();
    }

    /**
     * Runs one part, retrying with exponential backoff. After the last attempt the last exception is
     * rethrown wrapped in a {@link PartLoadException}, which names the part when the query has several.
     */
    ResultSetRewindable executePartWithRetry(String queryHash, String sparqlText, int partIndex, int partCount) {
        int attempt = 1;
        long backoffMs = retryInitialBackoffMs;
        while (true) {
            try {
                return executePart(sparqlText);
            } catch (RuntimeException e) {
                if (attempt >= retryMaxAttempts) {
                    throw new PartLoadException(partIndex, partCount, e);
                }
                logger.warn("SPARQL cache: attempt {}/{} failed for query {} part {}/{}, retrying in {} ms",
                        attempt, retryMaxAttempts, queryHash, partIndex, partCount, backoffMs, e);
                sleep(backoffMs);
                backoffMs = (long) (backoffMs * retryBackoffMultiplier);
                attempt++;
            }
        }
    }

    /**
     * One upstream request, read fully into memory: a truncated response fails here, never
     * half-way through the pivot.
     */
    ResultSetRewindable executePart(String sparqlText) {
        Query query = QueryFactory.create(sparqlText);
        try (QueryExecution qexec = QueryExecution.service(sparqlEndpoint)
                .query(query)
                .httpClient(http1Client)
                .timeout(15, TimeUnit.MINUTES)
                .build()) {
            return ResultSetFactory.copyResults(qexec.execSelect());
        }
    }

    /**
     * An upstream request exhausted its attempts. With several parts its message is prefixed
     * {@code part i/n: }; with one it is just the cause, as the lastError of an unpartitioned query.
     */
    static final class PartLoadException extends RuntimeException {
        final int partIndex;
        final int partCount;

        PartLoadException(int partIndex, int partCount, RuntimeException cause) {
            super(partCount > 1 ? "part " + partIndex + "/" + partCount + ": " + cause : String.valueOf(cause), cause);
            this.partIndex = partIndex;
            this.partCount = partCount;
        }
    }

    List<CachedQueryRow> buildRows(ResultSet resultSet, List<String> searchVars, String queryHash, long generation) {
        RowBuilder builder = new RowBuilder(searchVars, queryHash, generation);
        builder.accept(resultSet);
        return builder.build();
    }

    /**
     * Turns a sequence of result sets of the same query (its load parts) into cached rows, with state
     * shared across them: the pivot groups (or, for legacy queries, the dedup set) span every part.
     * The first result set fixes the result vars and the row shape.
     */
    private final class RowBuilder {
        private final List<String> searchVars;
        private final String queryHash;
        private final long generation;
        private List<String> resultVars;
        private boolean pivoted;
        private boolean langAware;
        private List<String> neutralVars;
        private final Map<String, PivotGroup> groups = new LinkedHashMap<>();
        private final List<CachedQueryRow> legacyRows = new ArrayList<>();
        private final Set<String> seen = new HashSet<>();

        RowBuilder(List<String> searchVars, String queryHash, long generation) {
            this.searchVars = searchVars;
            this.queryHash = queryHash;
            this.generation = generation;
        }

        void accept(ResultSet resultSet) {
            if (resultVars == null) {
                resultVars = resultSet.getResultVars();
                pivoted = resultVars.contains(LANG_VAR) || resultVars.contains(DB_VAR) || resultVars.contains(BG_VAR);
                langAware = resultVars.contains(LANG_VAR);
                neutralVars = resultVars.stream()
                        .filter(var -> !LANG_VAR.equals(var) && !DB_VAR.equals(var) && !BG_VAR.equals(var)
                                && !(langAware && PER_LANG_VARS.contains(var)))
                        .toList();
            }
            while (resultSet.hasNext()) {
                Map<String, String> values = extractValues(resultSet.next(), resultVars);
                if (pivoted) {
                    acceptPivoted(values);
                } else {
                    acceptLegacy(values);
                }
            }
        }

        List<CachedQueryRow> build() {
            return pivoted ? buildPivotedRows(groups, langAware, searchVars, resultVars, queryHash, generation)
                    : legacyRows;
        }

        private void acceptLegacy(Map<String, String> valueMap) {
            String label = valueMap.get(LABEL_VAR);
            if (label == null && searchVars.contains("pbid")) {
                label = valueMap.get("pbid");
            }
            if (label == null) {
                return;
            }
            StringBuilder searchSource = new StringBuilder();
            for (String varName : searchVars) {
                String value = LABEL_VAR.equals(varName) ? label : valueMap.get(varName);
                if (value != null && !value.isBlank()) {
                    if (searchSource.length() > 0) {
                        searchSource.append(' ');
                    }
                    searchSource.append(value);
                }
            }
            String payload = toJson(valueMap);
            if (seen.add(label + ' ' + payload)) {
                CachedQueryRow row = new CachedQueryRow(queryHash, generation,
                        truncate(label, LABEL_MAX_LENGTH),
                        truncate(SearchServiceImpl.normalize(searchSource.toString()), SEARCH_TEXT_MAX_LENGTH),
                        payload);
                row.setItemId(itemIdOf(valueMap));
                legacyRows.add(row);
            }
        }

        private void acceptPivoted(Map<String, String> values) {
            StringBuilder key = new StringBuilder();
            for (String var : neutralVars) {
                key.append(values.get(var)).append(' ');
            }
            PivotGroup group = groups.computeIfAbsent(key.toString(), k -> new PivotGroup());
            for (String var : neutralVars) {
                String value = values.get(var);
                if (value != null) {
                    group.neutral.putIfAbsent(var, value);
                }
            }
            CacheDb db = solutionDb(values.get(DB_VAR));
            if (db != null) {
                group.dbs.add(db);
            }
            CacheBitagapGroup bg = solutionBg(values.get(BG_VAR));
            if (bg != null) {
                group.bgs.add(bg);
            }
            if (langAware) {
                String langTag = values.get(LANG_VAR);
                CacheLang lang = solutionLang(langTag);
                for (String var : PER_LANG_VARS) {
                    String value = values.get(var);
                    if (value == null || value.isBlank()) {
                        continue;
                    }
                    if (lang != null) {
                        group.values(lang, var).add(value);
                    } else if (langTag == null) {
                        // Untagged literals (e.g. plain title properties) are language-neutral:
                        // they feed every language's search text and the label fallback.
                        // Values tagged with a non-UI language stay excluded.
                        group.untagged(var).add(value);
                    }
                }
            }
        }
    }

    /**
     * Builds the rows of a result set projecting any of the reserved {@code ?lang}/{@code ?db}/{@code ?bg}
     * vars, collected by {@link RowBuilder}: one row per grouping key: the values of every projected var except the reserved
     * ones and (when lang-aware) the per-lang vars. Lang-aware groups get per-language
     * label/searchText columns with fallback fill (en, else first non-empty language, else
     * aliases, else pbid); groups without {@code ?lang} get legacy-shaped single columns.
     * Collected {@code ?db}/{@code ?bg} values become the row's db_groups/bitagap_groups
     * membership. Reserved vars never enter the payload.
     */
    private List<CachedQueryRow> buildPivotedRows(Map<String, PivotGroup> groups, boolean langAware,
                                                  List<String> searchVars, List<String> resultVars,
                                                  String queryHash, long generation) {
        List<CachedQueryRow> rows = new ArrayList<>();
        for (PivotGroup group : groups.values()) {
            CachedQueryRow row = langAware
                    ? buildLangAwareRow(group, searchVars, resultVars, queryHash, generation)
                    : buildDbOnlyRow(group, searchVars, queryHash, generation);
            if (row != null) {
                row.setItemId(itemIdOf(group.neutral));
                row.setDbGroups(membershipToken(group.dbs, CacheDb::getCode));
                row.setBitagapGroups(membershipToken(group.bgs, CacheBitagapGroup::getCode));
                rows.add(row);
            }
        }
        return rows;
    }

    /** Legacy-shaped row (single label/search_text) for a db-aware query without ?lang. */
    private CachedQueryRow buildDbOnlyRow(PivotGroup group, List<String> searchVars, String queryHash,
                                          long generation) {
        String label = group.neutral.get(LABEL_VAR);
        if (label == null && searchVars.contains("pbid")) {
            label = group.neutral.get("pbid");
        }
        if (label == null) {
            return null;
        }
        StringBuilder searchSource = new StringBuilder();
        for (String varName : searchVars) {
            String value = LABEL_VAR.equals(varName) ? label : group.neutral.get(varName);
            if (value != null && !value.isBlank()) {
                if (searchSource.length() > 0) {
                    searchSource.append(' ');
                }
                searchSource.append(value);
            }
        }
        return new CachedQueryRow(queryHash, generation,
                truncate(label, LABEL_MAX_LENGTH),
                truncate(SearchServiceImpl.normalize(searchSource.toString()), SEARCH_TEXT_MAX_LENGTH),
                toJson(group.neutral));
    }

    private CachedQueryRow buildLangAwareRow(PivotGroup group, List<String> searchVars, List<String> resultVars,
                                             String queryHash, long generation) {
        Map<CacheLang, String> ownLabels = new EnumMap<>(CacheLang.class);
        for (CacheLang lang : CacheLang.values()) {
            group.firstValue(lang, LABEL_VAR).ifPresent(label -> ownLabels.put(lang, label));
        }
        String fallbackLabel = ownLabels.get(CacheLang.EN);
        if (fallbackLabel == null) {
            fallbackLabel = ownLabels.values().stream().findFirst().orElse(null);
        }
        if (fallbackLabel == null) {
            fallbackLabel = group.untagged(LABEL_VAR).stream().findFirst().orElse(null);
        }
        if (fallbackLabel == null) {
            fallbackLabel = group.firstValue(CacheLang.EN, ALIASES_VAR).orElse(null);
        }
        if (fallbackLabel == null) {
            for (CacheLang lang : CacheLang.values()) {
                fallbackLabel = group.firstValue(lang, ALIASES_VAR).orElse(null);
                if (fallbackLabel != null) {
                    break;
                }
            }
        }
        if (fallbackLabel == null && searchVars.contains("pbid")) {
            fallbackLabel = group.neutral.get("pbid");
        }
        if (fallbackLabel == null) {
            return null;
        }

        Map<CacheLang, String> labels = new EnumMap<>(CacheLang.class);
        Map<CacheLang, String> searchTexts = new EnumMap<>(CacheLang.class);
        for (CacheLang lang : CacheLang.values()) {
            String label = ownLabels.getOrDefault(lang, fallbackLabel);
            labels.put(lang, truncate(label, LABEL_MAX_LENGTH));

            StringBuilder searchSource = new StringBuilder();
            for (String varName : searchVars) {
                String value;
                if (PER_LANG_VARS.contains(varName)) {
                    LinkedHashSet<String> parts = new LinkedHashSet<>(group.values(lang, varName));
                    if (LABEL_VAR.equals(varName) && parts.isEmpty()) {
                        parts.add(label);
                    }
                    parts.addAll(group.untagged(varName));
                    value = String.join(" ", parts);
                } else {
                    value = group.neutral.get(varName);
                }
                if (value != null && !value.isBlank()) {
                    if (searchSource.length() > 0) {
                        searchSource.append(' ');
                    }
                    searchSource.append(value);
                }
            }
            searchTexts.put(lang, truncate(SearchServiceImpl.normalize(searchSource.toString()), SEARCH_TEXT_MAX_LENGTH));
        }

        Map<String, String> payloadMap = new LinkedHashMap<>();
        for (String var : resultVars) {
            String value = group.neutral.get(var);
            if (value != null) {
                payloadMap.put(var, value);
            }
        }
        for (String var : PER_LANG_VARS) {
            if (!resultVars.contains(var)) {
                continue;
            }
            LinkedHashSet<String> untagged = group.untagged(var);
            if (!untagged.isEmpty()) {
                // Language-neutral values keep the plain var key; tagged values override it
                // at display time when present for the requested language.
                payloadMap.put(var, ALIASES_VAR.equals(var) ? String.join(" | ", untagged) : untagged.iterator().next());
            }
            for (CacheLang lang : CacheLang.values()) {
                LinkedHashSet<String> values = group.values(lang, var);
                if (values.isEmpty()) {
                    continue;
                }
                String value = ALIASES_VAR.equals(var) ? String.join(" | ", values) : values.iterator().next();
                payloadMap.put(var + "_" + lang.getCode(), value);
            }
        }
        return new CachedQueryRow(queryHash, generation, labels, searchTexts, toJson(payloadMap));
    }

    /** Language tag of one solution; null (row kept, no per-lang data) when unbound or not a UI language. */
    private CacheLang solutionLang(String langTag) {
        try {
            return CacheLang.from(langTag);
        } catch (IllegalArgumentException e) {
            logger.debug("SPARQL cache: ignoring values with unexpected language tag {}", langTag);
            return null;
        }
    }

    /** Database group of one solution; null (row kept, no membership added) when unbound or unknown. */
    private CacheDb solutionDb(String dbToken) {
        try {
            return CacheDb.from(dbToken);
        } catch (IllegalArgumentException e) {
            logger.debug("SPARQL cache: ignoring membership with unexpected database token {}", dbToken);
            return null;
        }
    }

    /** BITAGAP subgroup of one solution; null (row kept, no membership added) when unbound or unknown. */
    private CacheBitagapGroup solutionBg(String bgToken) {
        try {
            return CacheBitagapGroup.from(bgToken);
        } catch (IllegalArgumentException e) {
            logger.debug("SPARQL cache: ignoring membership with unexpected subgroup token {}", bgToken);
            return null;
        }
    }

    /** Q-ID the row represents: first non-null among item / target_item / analytic_item; null if none. */
    private static String itemIdOf(Map<String, String> values) {
        for (String var : ITEM_VARS) {
            String value = values.get(var);
            if (value != null && !value.isBlank()) {
                return truncate(value, 32);
            }
        }
        return null;
    }

    /** Space-delimited padded membership tokens (" BETA BITECA "), matched with LIKE '% BETA %'. */
    private static <T> String membershipToken(Collection<T> members, java.util.function.Function<T, String> code) {
        if (members.isEmpty()) {
            return null;
        }
        return members.stream().map(code).collect(Collectors.joining(" ", " ", " "));
    }

    /** Accumulator for one pivoted row: neutral var values, memberships, per-language collected values. */
    private static final class PivotGroup {
        final Map<String, String> neutral = new LinkedHashMap<>();
        final LinkedHashSet<CacheDb> dbs = new LinkedHashSet<>();
        final LinkedHashSet<CacheBitagapGroup> bgs = new LinkedHashSet<>();
        final Map<CacheLang, Map<String, LinkedHashSet<String>>> perLang = new EnumMap<>(CacheLang.class);
        /** Values of per-lang vars whose solutions carry no language tag (plain literals). */
        final Map<String, LinkedHashSet<String>> untaggedPerLang = new LinkedHashMap<>();

        LinkedHashSet<String> values(CacheLang lang, String var) {
            return perLang.computeIfAbsent(lang, l -> new LinkedHashMap<>())
                    .computeIfAbsent(var, v -> new LinkedHashSet<>());
        }

        LinkedHashSet<String> untagged(String var) {
            return untaggedPerLang.computeIfAbsent(var, v -> new LinkedHashSet<>());
        }

        Optional<String> firstValue(CacheLang lang, String var) {
            return values(lang, var).stream().findFirst();
        }
    }

    private static Map<String, String> extractValues(QuerySolution solution, List<String> resultVars) {
        Map<String, String> valueMap = new LinkedHashMap<>();
        for (String varName : resultVars) {
            if (!solution.contains(varName)) {
                continue;
            }
            RDFNode node = solution.get(varName);
            if (node.isLiteral()) {
                valueMap.put(varName, node.asLiteral().getString());
            } else if (node.isResource()) {
                valueMap.put(varName, extractQNumber(node.asResource().getURI()));
            }
        }
        return valueMap;
    }

    private List<Option> searchRows(String queryHash, long generation, String q, int resultLimit, CacheLang lang,
                                    CacheDb db, CacheBitagapGroup bg) {
        String term = SearchServiceImpl.normalize(q);
        if (term == null || term.isBlank()) {
            return List.of();
        }
        List<String> words = Arrays.stream(term.split("\\s+"))
                .filter(word -> !word.isBlank())
                .limit(MAX_SEARCH_WORDS)
                .toList();
        if (words.isEmpty()) {
            return List.of();
        }
        List<String> escapedWords = words.stream().map(SparqlCacheServiceImpl::escapeLike).toList();
        List<CachedQueryRow> candidates =
                rowRepository.searchCandidates(queryHash, generation, escapedWords, candidateLimit, lang, db, bg);

        List<Option> options = new ArrayList<>();
        candidates.stream()
                .map(row -> Map.entry(row, SearchServiceImpl.rank(row.getSearchText(lang), words)))
                .filter(entry -> entry.getValue() < Integer.MAX_VALUE)
                .sorted(Map.Entry.comparingByValue())
                .limit(resultLimit)
                .forEach(entry -> options.add(new Option(entry.getKey().getLabel(lang),
                        displayMap(entry.getKey().getPayload(), lang))));
        return options;
    }

    /**
     * Payload as sent to the client. Legacy rows pass through untouched; lang-aware rows get the
     * per-language keys resolved to the flat legacy shape (label/aliases/desc in the requested
     * language, falling back to en, then to any language that has a value).
     */
    private Map<String, String> displayMap(String payload, CacheLang lang) {
        Map<String, String> raw = fromJson(payload);
        if (lang == null) {
            return raw;
        }
        Map<String, String> resolved = new LinkedHashMap<>();
        raw.forEach((key, value) -> {
            if (!PER_LANG_KEYS.contains(key)) {
                resolved.put(key, value);
            }
        });
        for (String var : PER_LANG_VARS) {
            String value = raw.get(var + "_" + lang.getCode());
            if (value == null) {
                value = raw.get(var + "_" + CacheLang.EN.getCode());
            }
            if (value == null) {
                for (CacheLang candidate : CacheLang.values()) {
                    value = raw.get(var + "_" + candidate.getCode());
                    if (value != null) {
                        break;
                    }
                }
            }
            if (value != null) {
                resolved.put(var, value);
            }
        }
        return resolved;
    }

    private int evictUnused() {
        Instant cutoff = Instant.now().minus(Duration.ofDays(evictAfterDays));
        int evicted = 0;
        for (CachedQuery cq : queryRepository.findByLastAccessedAtBefore(cutoff)) {
            String hash = cq.getQueryHash();
            if (inFlight.containsKey(hash)) {
                continue;
            }
            rowRepository.deleteByQueryHash(hash);
            queryRepository.deleteById(hash);
            generationByHash.remove(hash);
            traitsByHash.remove(hash);
            lastTouchMillis.remove(hash);
            evicted++;
            logger.info("SPARQL cache: evicted query {} (hint: {}), last accessed {}", hash, cq.getLabelHint(), cq.getLastAccessedAt());
        }
        return evicted;
    }

    /**
     * Records a usage (observability) and updates last_accessed_at (eviction input).
     * The usage increment is always counted in memory; the DB write (counter plus
     * last_accessed_at) is throttled to at most once per hour per query.
     */
    private void touch(String queryHash) {
        pendingUsage.computeIfAbsent(queryHash, h -> new LongAdder()).increment();
        long now = System.currentTimeMillis();
        Long lastFlush = lastTouchMillis.get(queryHash);
        if (lastFlush == null || now - lastFlush > TOUCH_THROTTLE_MILLIS) {
            lastTouchMillis.put(queryHash, now);
            flushPendingUsage(queryHash);
        }
    }

    /** Persists one query's pending usage delta (if any) and clears it. */
    private void flushPendingUsage(String queryHash) {
        LongAdder adder = pendingUsage.remove(queryHash);
        long delta = adder == null ? 0 : adder.sum();
        queryRepository.touch(queryHash, Instant.now(), delta);
    }

    /**
     * Persists every pending usage delta. Called before the nightly refresh evicts unused queries,
     * so a query touched only in memory since the last throttled flush isn't mistaken for unused.
     */
    private void flushPendingUsage() {
        for (String queryHash : List.copyOf(pendingUsage.keySet())) {
            flushPendingUsage(queryHash);
        }
    }

    private void recordError(String queryHash, Exception e) {
        try {
            queryRepository.findById(queryHash).ifPresent(cq -> {
                String error = e instanceof PartLoadException ? e.getMessage() : String.valueOf(e);
                cq.setLastError(truncate(error, LAST_ERROR_MAX_LENGTH));
                queryRepository.save(cq);
            });
        } catch (Exception persistError) {
            logger.warn("SPARQL cache: could not record load error for query {}", queryHash, persistError);
        }
    }

    private int effectiveLimit(Integer limit) {
        if (limit == null || limit <= 0) {
            return maxResultLimit;
        }
        return Math.min(limit, maxResultLimit);
    }

    static String normalizeSearchVars(String searchVars) {
        if (searchVars == null || searchVars.isBlank()) {
            return DEFAULT_SEARCH_VARS;
        }
        Set<String> vars = new LinkedHashSet<>();
        for (String var : searchVars.split(",")) {
            String trimmed = var.trim();
            // ?lang, ?db and ?bg are reserved pivot discriminators, never searchable values.
            if (!trimmed.isEmpty() && !LANG_VAR.equals(trimmed) && !DB_VAR.equals(trimmed)
                    && !BG_VAR.equals(trimmed)) {
                vars.add(trimmed);
            }
        }
        return vars.isEmpty() ? DEFAULT_SEARCH_VARS : String.join(",", vars);
    }

    private static List<String> splitSearchVars(String searchVars) {
        return Arrays.asList(normalizeSearchVars(searchVars).split(","));
    }

    private static String escapeLike(String word) {
        return word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }

    private String toJson(Map<String, String> valueMap) {
        try {
            return objectMapper.writeValueAsString(valueMap);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize cached row payload", e);
        }
    }

    private Map<String, String> fromJson(String payload) {
        try {
            return objectMapper.readValue(payload, new TypeReference<Map<String, String>>() {
            });
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not deserialize cached row payload", e);
        }
    }

    private static String extractQNumber(String uri) {
        return uri.substring(uri.lastIndexOf('/') + 1);
    }

    private static String snippet(String sparqlText) {
        if (sparqlText == null) {
            return null;
        }
        String collapsed = sparqlText.replaceAll("\\s+", " ").trim();
        return truncate(collapsed, 120);
    }

    private static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() > max ? value.substring(0, max) : value;
    }

    private static void sleep(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
