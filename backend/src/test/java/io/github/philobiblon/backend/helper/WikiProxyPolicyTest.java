package io.github.philobiblon.backend.helper;

import io.github.philobiblon.backend.error.WikiProxyActionNotAllowedException;
import org.junit.jupiter.api.Test;

import java.util.LinkedHashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class WikiProxyPolicyTest {

    /** Builds a parameter map from name/value pairs; a repeated name gets several values. */
    private static Map<String, String[]> params(String... pairs) {
        Map<String, String[]> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.merge(pairs[i], new String[]{pairs[i + 1]}, (a, b) -> {
                String[] merged = new String[a.length + b.length];
                System.arraycopy(a, 0, merged, 0, a.length);
                System.arraycopy(b, 0, merged, a.length, b.length);
                return merged;
            });
        }
        return map;
    }

    private static void rejected(String method, Map<String, String[]> params) {
        WikiProxyActionNotAllowedException e = assertThrows(WikiProxyActionNotAllowedException.class,
                () -> WikiProxyPolicy.checkAnonymous(method, params));
        assertEquals("action-not-allowed", e.getCode());
    }

    @Test
    void allowsEntityReadsAsTheUiSendsThem() {
        assertDoesNotThrow(() -> WikiProxyPolicy.checkAnonymous("GET",
                params("action", "wbgetentities", "ids", "P2", "format", "json", "origin", "*")));
        assertDoesNotThrow(() -> WikiProxyPolicy.checkAnonymous("GET",
                params("action", "wbgetentities", "ids", "Q1|Q2", "languages", "ca|es", "format", "json")));
    }

    @Test
    void allowsWikibaseEditEntityLookups() {
        assertDoesNotThrow(() -> WikiProxyPolicy.checkAnonymous("GET",
                params("action", "wbgetentities", "ids", "Q1", "props", "claims", "format", "json")));
    }

    @Test
    void allowsEntitySearch() {
        assertDoesNotThrow(() -> WikiProxyPolicy.checkAnonymous("GET",
                params("action", "wbsearchentities", "search", "Celestina", "language", "es", "type", "item")));
    }

    @Test
    void allowsTheWikitextOfAPage() {
        assertDoesNotThrow(() -> WikiProxyPolicy.checkAnonymous("GET",
                params("action", "parse", "page", "Item_talk:Q1", "prop", "wikitext", "formatversion", "2", "format", "json")));
    }

    @Test
    void rejectsOtherActions() {
        rejected("GET", params("action", "query", "list", "recentchanges"));
        rejected("GET", params("action", "query", "meta", "tokens"));
        rejected("GET", params("action", "wbeditentity", "id", "Q1"));
        rejected("GET", params("action", "help"));
    }

    @Test
    void rejectsAMissingAction() {
        rejected("GET", params("format", "json"));
    }

    @Test
    void rejectsARepeatedAction() {
        rejected("GET", params("action", "parse", "action", "query", "page", "X", "prop", "wikitext"));
        rejected("GET", params("action", "wbgetentities", "action", "wbgetentities", "ids", "Q1"));
    }

    @Test
    void rejectsActionsWithTheWrongCase() {
        rejected("GET", params("action", "Parse", "page", "X", "prop", "wikitext"));
    }

    @Test
    void rejectsParseOfArbitraryText() {
        rejected("GET", params("action", "parse", "text", "{{expensive}}", "prop", "wikitext"));
        rejected("GET", params("action", "parse", "page", "X", "text", "{{expensive}}", "prop", "wikitext"));
    }

    @Test
    void rejectsParseWithoutWikitextProp() {
        rejected("GET", params("action", "parse", "page", "X"));
        rejected("GET", params("action", "parse", "page", "X", "prop", "text"));
        rejected("GET", params("action", "parse", "page", "X", "prop", "wikitext|text"));
        rejected("GET", params("action", "parse", "page", "X", "prop", "wikitext", "prop", "text"));
    }

    @Test
    void rejectsParseWithoutPage() {
        rejected("GET", params("action", "parse", "prop", "wikitext"));
    }

    @Test
    void rejectsNonGetMethods() {
        rejected("POST", params("action", "wbgetentities", "ids", "Q1"));
        rejected("PUT", params("action", "wbgetentities", "ids", "Q1"));
        rejected("DELETE", params("action", "wbgetentities", "ids", "Q1"));
    }
}
