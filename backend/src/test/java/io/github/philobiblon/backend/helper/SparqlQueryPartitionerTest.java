package io.github.philobiblon.backend.helper;

import org.apache.jena.query.Query;
import org.apache.jena.query.QueryFactory;
import org.apache.jena.sparql.syntax.ElementData;
import org.apache.jena.sparql.syntax.ElementGroup;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SparqlQueryPartitionerTest {

    private final SparqlQueryPartitioner partitioner = new SparqlQueryPartitioner();

    private static final String PREFIX = "PREFIX wdt: <https://database.factgrid.de/prop/direct/>\n";

    /** The global search template as globalSearchQuery() emits it, with the FactGrid SPARQL_QUERY_PREFIX. */
    private static final String GLOBAL_PREFIX = "PREFIX owl:<http://www.w3.org/2002/07/owl#>\n"
            + "PREFIX schema:<http://schema.org/>\nPREFIX skos:<http://www.w3.org/2004/02/skos/core#>\n"
            + "PREFIX rdfs:<http://www.w3.org/2000/01/rdf-schema#>\nPREFIX wd:<https://database.factgrid.de/entity/>\n"
            + "PREFIX wdt:<https://database.factgrid.de/prop/direct/>\nPREFIX p:<https://database.factgrid.de/prop/>\n"
            + "PREFIX pq:<https://database.factgrid.de/prop/qualifier/>";
    private static final String GLOBAL = GLOBAL_PREFIX + """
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
            """;

    /** Values of the single top-level VALUES ?part block of a part. */
    private static List<String> partValues(String partText) {
        Query query = QueryFactory.create(partText);
        List<ElementData> blocks = ((ElementGroup) query.getQueryPattern()).getElements().stream()
                .filter(ElementData.class::isInstance).map(ElementData.class::cast).toList();
        assertEquals(1, blocks.size());
        assertEquals("part", blocks.get(0).getVars().get(0).getVarName());
        assertEquals(1, blocks.get(0).getVars().size());
        return blocks.get(0).getRows().stream()
                .map(row -> row.get(blocks.get(0).getVars().get(0)).getLiteralLexicalForm()).toList();
    }

    private void assertUnchanged(String text) {
        assertEquals(List.of(text), partitioner.partition(text));
    }

    @Test
    void queryWithoutPartBlockIsOnePartUnchanged() {
        assertUnchanged(PREFIX + "SELECT ?item WHERE { ?item wdt:P476 ?pbid }");
    }

    @Test
    void topLevelPartBlockSplitsIntoOnePartPerValueInOrder() {
        List<String> parts = partitioner.partition(PREFIX
                + "SELECT ?item WHERE { VALUES ?part { \"a\" \"b\" \"c\" } ?item wdt:P476 ?pbid . "
                + "FILTER(CONTAINS(?pbid, ?part)) }");

        assertEquals(3, parts.size());
        assertEquals(List.of("a"), partValues(parts.get(0)));
        assertEquals(List.of("b"), partValues(parts.get(1)));
        assertEquals(List.of("c"), partValues(parts.get(2)));
        for (String part : parts) {
            assertTrue(part.contains("https://database.factgrid.de/prop/direct/"), part);
            assertTrue(part.toLowerCase().contains("contains(?pbid, ?part)"), part);
        }
    }

    @Test
    void builtinPrefixesNeedNoPrefixLine() {
        List<String> parts = partitioner.partition("SELECT ?item ?label WHERE { VALUES ?part { 1 2 } "
                + "?item <http://x/p> ?part . SERVICE wikibase:label { bd:serviceParam wikibase:language \"en\" } }");

        assertEquals(2, parts.size());
        for (String part : parts) {
            // Each part parses on its own: the built-in prefixes it uses are declared in it.
            QueryFactory.create(part);
            assertTrue(part.contains("http://wikiba.se/ontology#"), part);
        }
    }

    @Test
    void singleRowBlockIsOnePartUnchanged() {
        assertUnchanged("SELECT ?item WHERE { VALUES ?part { \"a\" } ?item <http://x/p> ?part }");
    }

    @Test
    void nestedBlocksAreIgnored() {
        assertUnchanged("SELECT ?item WHERE { ?item <http://x/p> ?o OPTIONAL { VALUES ?part { \"a\" \"b\" } "
                + "?item <http://x/q> ?part } }");
        assertUnchanged("SELECT ?item WHERE { { VALUES ?part { \"a\" \"b\" } ?item <http://x/p> ?part } "
                + "UNION { ?item <http://x/q> ?o } }");
        assertUnchanged("SELECT ?item WHERE { { SELECT ?item WHERE { VALUES ?part { \"a\" \"b\" } "
                + "?item <http://x/p> ?part } } }");
    }

    @Test
    void blockWithOtherVarsIsIgnored() {
        assertUnchanged("SELECT ?item WHERE { VALUES (?part ?x) { (\"a\" 1) (\"b\" 2) } ?item <http://x/p> ?part }");
        assertUnchanged("SELECT ?item WHERE { VALUES ?other { \"a\" \"b\" } ?item <http://x/p> ?other }");
    }

    @Test
    void projectedPartIsIgnored() {
        assertUnchanged("SELECT ?part ?item WHERE { VALUES ?part { \"a\" \"b\" } ?item <http://x/p> ?part }");
        assertUnchanged("SELECT * WHERE { VALUES ?part { \"a\" \"b\" } ?item <http://x/p> ?part }");
    }

    @Test
    void trailingValuesClauseIsIgnored() {
        assertUnchanged("SELECT ?item WHERE { ?item <http://x/p> ?part } VALUES ?part { \"a\" \"b\" }");
    }

    @Test
    void unparseableTextIsOnePartUnchanged() {
        assertUnchanged("SELECT ?item WHERE {");
    }

    @Test
    void globalSearchQuerySplitsIntoEightTables() {
        List<String> parts = partitioner.partition(GLOBAL);

        assertEquals(8, parts.size());
        List<String> tables = parts.stream().map(part -> partValues(part).get(0).trim()).toList();
        assertEquals(List.of("bibid", "bioid", "geoid", "insid", "libid", "manid", "subid", "texid"), tables);
        for (String part : parts) {
            Query query = QueryFactory.create(part);
            assertEquals(List.of("item", "pbid", "lang", "label", "aliases", "desc"), query.getResultVars());
        }
    }
}
