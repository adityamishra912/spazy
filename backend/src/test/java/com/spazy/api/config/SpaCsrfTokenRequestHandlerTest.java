package com.spazy.api.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertSame;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.DefaultCsrfToken;

class SpaCsrfTokenRequestHandlerTest {
    @Test
    void exposesRawTokenSeparatelyWhileKeepingMaskedRequestAttribute() {
        SecurityConfig.SpaCsrfTokenRequestHandler handler =
                new SecurityConfig.SpaCsrfTokenRequestHandler();
        MockHttpServletRequest request = new MockHttpServletRequest();
        CsrfToken rawToken = new DefaultCsrfToken("X-XSRF-TOKEN", "_csrf", "raw-token");

        handler.handle(request, new MockHttpServletResponse(), () -> rawToken);

        assertSame(rawToken, request.getAttribute(SecurityConfig.RAW_CSRF_TOKEN_ATTRIBUTE));
        CsrfToken maskedToken = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        assertNotEquals(rawToken.getToken(), maskedToken.getToken());

        request.addHeader(rawToken.getHeaderName(), rawToken.getToken());
        assertEquals(rawToken.getToken(), handler.resolveCsrfTokenValue(request, rawToken));

        MockHttpServletRequest parameterRequest = new MockHttpServletRequest();
        parameterRequest.setParameter(rawToken.getParameterName(), maskedToken.getToken());
        assertEquals(rawToken.getToken(), handler.resolveCsrfTokenValue(parameterRequest, rawToken));
    }

}
