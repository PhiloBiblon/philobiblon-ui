package io.github.philobiblon.backend.service.impl;

import com.github.scribejava.core.model.OAuth1AccessToken;
import io.github.philobiblon.backend.error.WikiProxyActionNotAllowedException;
import io.github.philobiblon.backend.error.WikibaseException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Access checks of the wiki proxy. They run before anything is sent upstream, so no network is needed. */
class WikibaseOAuthServiceImplTest {

    private static final String AUTH = "OAuth oauth_token=\"tok\", oauth_token_secret=\"sec\"";

    private WikibaseOAuthServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new WikibaseOAuthServiceImpl("key", "secret", "http://localhost/callback",
                "http://wiki.invalid/w/api.php", "http://wiki.invalid/w/index.php", "http://wiki.invalid/wiki/");
    }

    private static MockHttpServletRequest request(String method, String query) {
        MockHttpServletRequest request = new MockHttpServletRequest(method, "/w/api.php");
        request.setQueryString(query);
        for (String pair : query.split("&")) {
            String[] kv = pair.split("=", 2);
            request.addParameter(kv[0], kv.length > 1 ? kv[1] : "");
        }
        return request;
    }

    @Test
    void anonymousAllowedReadPassesWithoutToken() {
        assertNull(service.checkAccess(request("GET", "action=wbgetentities&ids=P2&format=json")));
        assertNull(service.checkAccess(request("GET", "action=parse&page=Ui_SortedProperties&prop=wikitext&format=json")));
    }

    @Test
    void anonymousOtherActionIsNotAllowed() {
        WikiProxyActionNotAllowedException e = assertThrows(WikiProxyActionNotAllowedException.class,
                () -> service.checkAccess(request("GET", "action=query&list=recentchanges&format=json")));
        assertEquals("action-not-allowed", e.getCode());
    }

    @Test
    void anonymousOtherActionIsRejectedByRedirectBeforeAnyUpstreamCall() {
        assertThrows(WikiProxyActionNotAllowedException.class,
                () -> service.redirect(request("GET", "action=query&list=allpages&format=json"), null));
    }

    @Test
    void anonymousHeadIsNotAllowedInsteadOfFailing() {
        assertThrows(WikiProxyActionNotAllowedException.class,
                () -> service.checkAccess(request("HEAD", "action=wbgetentities&ids=P2&format=json")));
    }

    @Test
    void anonymousPostStillAnswersSessionExpired() {
        MockHttpServletRequest post = request("POST", "action=wbeditentity&format=json");
        WikibaseException e = assertThrows(WikibaseException.class, () -> service.checkAccess(post));
        assertEquals("session-expired", e.getCode());
    }

    @Test
    void unknownTokenAnswersSessionExpired() {
        MockHttpServletRequest get = request("GET", "action=wbgetentities&ids=Q1&format=json");
        get.addHeader("Authorization", AUTH);
        WikibaseException e = assertThrows(WikibaseException.class, () -> service.checkAccess(get));
        assertEquals("session-expired", e.getCode());
    }

    @Test
    void validSessionPassesAnyAction() {
        OAuth1AccessToken token = new OAuth1AccessToken("tok", "sec");
        service.accessTokens.put("tok", token);

        MockHttpServletRequest tokens = request("GET", "action=query&meta=tokens&type=csrf&format=json");
        tokens.addHeader("Authorization", AUTH);
        assertSame(token, service.checkAccess(tokens));

        MockHttpServletRequest edit = request("POST", "action=wbeditentity&format=json");
        edit.addHeader("Authorization", AUTH);
        assertSame(token, service.checkAccess(edit));
    }
}
