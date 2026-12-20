package io.github.philobiblon.backend.controller.impl;

import io.github.philobiblon.backend.error.WikiProxyActionNotAllowedException;
import io.github.philobiblon.backend.error.WikibaseExceptionHandler;
import io.github.philobiblon.backend.service.WikibaseOAuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ProxyControllerImplTest {

    private WikibaseOAuthService oauthService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        oauthService = mock(WikibaseOAuthService.class);
        ProxyControllerImpl controller = new ProxyControllerImpl();
        ReflectionTestUtils.setField(controller, "wikibaseOAuthService", oauthService);
        mockMvc = MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new WikibaseExceptionHandler())
                .build();
    }

    @Test
    void forwardsTheApiEndpoint() throws Exception {
        when(oauthService.redirect(any(), isNull())).thenReturn("{\"entities\":{}}");

        mockMvc.perform(get("/w/api.php").param("action", "wbgetentities").param("ids", "P2"))
                .andExpect(status().isOk())
                .andExpect(content().string("{\"entities\":{}}"));
    }

    @Test
    void doesNotProxyOtherWikiPaths() throws Exception {
        mockMvc.perform(get("/w/index.php").param("title", "Special:RecentChangesLinked"))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/w/rest.php/v1/page/X"))
                .andExpect(status().isNotFound());
        verifyNoInteractions(oauthService);
    }

    @Test
    void notAllowedActionAnswers403WithAMediaWikiStyleError() throws Exception {
        when(oauthService.redirect(any(), isNull()))
                .thenThrow(new WikiProxyActionNotAllowedException("This action is not allowed without a session."));

        mockMvc.perform(get("/w/api.php").param("action", "query").param("list", "recentchanges"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("action-not-allowed"));
    }

    @Test
    void otherMethodsAnswer405WithoutReachingTheService() throws Exception {
        mockMvc.perform(put("/w/api.php").param("action", "wbgetentities"))
                .andExpect(status().isMethodNotAllowed());
        mockMvc.perform(delete("/w/api.php").param("action", "wbgetentities"))
                .andExpect(status().isMethodNotAllowed());
        verifyNoInteractions(oauthService);
    }

    @Test
    void plainOptionsIsAnsweredBySpringWithoutReachingTheService() throws Exception {
        mockMvc.perform(options("/w/api.php"))
                .andExpect(status().isOk())
                .andExpect(header().string("Allow", org.hamcrest.Matchers.containsString("POST")));
        verifyNoInteractions(oauthService);
    }
}
