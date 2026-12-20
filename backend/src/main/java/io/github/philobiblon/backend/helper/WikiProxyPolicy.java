package io.github.philobiblon.backend.helper;

import io.github.philobiblon.backend.error.WikiProxyActionNotAllowedException;

import java.util.Map;
import java.util.Set;

/**
 * Which Wikibase API requests the {@code /w/api.php} proxy forwards without an OAuth session: only
 * the read actions the UI sends anonymously. That is entity reads and entity search (including the
 * {@code wbgetentities} lookups {@code wikibase-edit} makes before an edit) and the wikitext of a
 * wiki page. Requests with a session are not checked here: the session itself is the control.
 */
public final class WikiProxyPolicy {

    static final Set<String> ANONYMOUS_ACTIONS = Set.of("wbgetentities", "wbsearchentities", "parse");

    private WikiProxyPolicy() {
    }

    /**
     * Throws {@link WikiProxyActionNotAllowedException} unless an anonymous request with this method
     * and these parameters may be forwarded. Parameters are checked as the servlet sees them, so a
     * repeated {@code action} (MediaWiki would act on the last one) is rejected.
     */
    public static void checkAnonymous(String method, Map<String, String[]> params) {
        if (!"GET".equals(method)) {
            throw notAllowed("Only GET requests are allowed without a session.");
        }
        String action = single(params, "action");
        if (action == null || !ANONYMOUS_ACTIONS.contains(action)) {
            throw notAllowed("This action is not allowed without a session.");
        }
        if ("parse".equals(action)) {
            checkParse(params);
        }
    }

    /** Only the wikitext of an existing page: rendering arbitrary text is expensive upstream. */
    private static void checkParse(Map<String, String[]> params) {
        if (single(params, "page") == null || params.containsKey("text")
                || !"wikitext".equals(single(params, "prop"))) {
            throw notAllowed("Without a session, parse only returns the wikitext of a page.");
        }
    }

    /** The parameter's only value, or null when it is missing or repeated. */
    private static String single(Map<String, String[]> params, String name) {
        String[] values = params.get(name);
        return values != null && values.length == 1 ? values[0] : null;
    }

    private static WikiProxyActionNotAllowedException notAllowed(String message) {
        return new WikiProxyActionNotAllowedException(message);
    }
}
