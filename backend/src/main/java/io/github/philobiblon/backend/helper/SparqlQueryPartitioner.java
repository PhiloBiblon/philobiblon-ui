package io.github.philobiblon.backend.helper;

import org.apache.jena.query.Query;
import org.apache.jena.query.QueryException;
import org.apache.jena.query.QueryFactory;
import org.apache.jena.query.Syntax;
import org.apache.jena.shared.PrefixMapping;
import org.apache.jena.sparql.core.Var;
import org.apache.jena.sparql.engine.binding.Binding;
import org.apache.jena.sparql.syntax.Element;
import org.apache.jena.sparql.syntax.ElementData;
import org.apache.jena.sparql.syntax.ElementGroup;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Splits a cached query into the parts the cache loader sends upstream one by one.
 * <p>
 * A query declares its parts with a reserved {@code VALUES ?part { ... }} block placed directly in
 * the top-level group of its {@code WHERE} clause: each value becomes one part, a copy of the query
 * whose block is reduced to that single value. The block must have 2 or more rows, {@code ?part} as
 * its only variable, and {@code ?part} must not be projected (it would enter the pivot key). In any
 * other case — no block, a block nested in an {@code OPTIONAL}/{@code UNION}/subquery, extra
 * variables, a single row, a projected {@code ?part}, an unparseable text — the query is returned
 * unchanged as its only part, so it is sent upstream exactly as today.
 * <p>
 * Parts are produced by parsing with Jena and serializing again: equivalent to the original, not
 * byte-identical, and they declare Blazegraph's built-in prefixes explicitly.
 */
@Component
public class SparqlQueryPartitioner {

    /** Reserved var of the {@code VALUES ?part { ... }} block that splits a cached query's load. */
    public static final String PART_VAR = "part";

    public List<String> partition(String sparqlText) {
        Query query = parse(sparqlText);
        if (query == null || !query.isSelectType() || query.getResultVars().contains(PART_VAR)) {
            return List.of(sparqlText);
        }
        int index = partBlockIndex(query);
        if (index < 0) {
            return List.of(sparqlText);
        }
        ElementData block = (ElementData) ((ElementGroup) query.getQueryPattern()).get(index);
        Var partVar = block.getVars().get(0);
        List<String> parts = new ArrayList<>();
        for (Binding row : block.getRows()) {
            // A fresh parse per part: the syntax tree is mutated in place.
            Query part = parse(sparqlText);
            ElementData single = new ElementData();
            single.add(partVar);
            single.add(row);
            ((ElementGroup) part.getQueryPattern()).getElements().set(index, single);
            parts.add(part.serialize());
        }
        return parts;
    }

    /** Position of the single top-level {@code VALUES ?part} block with 2+ rows, or -1. */
    private static int partBlockIndex(Query query) {
        if (!(query.getQueryPattern() instanceof ElementGroup group)) {
            return -1;
        }
        int found = -1;
        List<Element> elements = group.getElements();
        for (int i = 0; i < elements.size(); i++) {
            if (elements.get(i) instanceof ElementData data && declaresPartVar(data)) {
                if (found >= 0) {
                    return -1;
                }
                found = i;
            }
        }
        if (found < 0) {
            return -1;
        }
        ElementData data = (ElementData) elements.get(found);
        boolean onlyPartVar = data.getVars().size() == 1;
        return onlyPartVar && data.getRows().size() >= 2 ? found : -1;
    }

    private static boolean declaresPartVar(ElementData data) {
        return data.getVars().stream().anyMatch(var -> PART_VAR.equals(var.getVarName()));
    }

    private static Query parse(String sparqlText) {
        try {
            Query query = new Query();
            // a copy: the parser adds the query's own PREFIX lines to the mapping, and the shared one is locked
            query.setPrefixMapping(PrefixMapping.Factory.create().setNsPrefixes(SparqlQueryValidator.BUILTIN_PREFIXES));
            QueryFactory.parse(query, sparqlText, null, Syntax.syntaxSPARQL_11);
            return query;
        } catch (QueryException e) {
            return null;
        }
    }
}
