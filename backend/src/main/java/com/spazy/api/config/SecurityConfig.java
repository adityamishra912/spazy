package com.spazy.api.config;

import com.spazy.api.service.GoogleOAuthSuccessHandler;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import java.io.IOException;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.*;
import org.springframework.security.web.context.*;
import org.springframework.util.StringUtils;
import org.springframework.web.cors.*;
import java.util.List;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Configuration
@EnableWebSecurity
public class SecurityConfig {
    private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);
    @Value("${app.cors.allowed-origin}") private String origin;
    @Value("${GOOGLE_CLIENT_ID:}") private String googleClientId;
    @Value("${GOOGLE_CLIENT_SECRET:}") private String googleClientSecret;

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, GoogleOAuthSuccessHandler handler) throws Exception {
        HttpSecurity configured = http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf
                        .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler()))
                .addFilterBefore(new OncePerRequestFilter() {
                    @Override
                    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                                    FilterChain filterChain) throws ServletException, IOException {
                        if ("POST".equalsIgnoreCase(request.getMethod())
                                && "/api/auth/login".equals(request.getRequestURI())) {
                            boolean cookiePresent = false;
                            boolean matches = false;
                            jakarta.servlet.http.Cookie[] cookies = request.getCookies();
                            String header = request.getHeader("X-XSRF-TOKEN");
                            if (cookies != null) {
                                for (jakarta.servlet.http.Cookie cookie : cookies) {
                                    if ("XSRF-TOKEN".equals(cookie.getName())) {
                                        cookiePresent = true;
                                        matches = cookie.getValue().equals(header);
                                        break;
                                    }
                                }
                            }
                            log.warn("LOGIN REQUEST REACHED SECURITY CHAIN: origin={}, csrfHeaderPresent={}, csrfCookiePresent={}, csrfHeaderMatchesCookie={}, sessionCookiePresent={}",
                                    request.getHeader("Origin"), StringUtils.hasText(header), cookiePresent, matches,
                                    request.getSession(false) != null);
                        }
                        filterChain.doFilter(request, response);
                    }
                }, org.springframework.security.web.csrf.CsrfFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/health", "/api/check/**", "/api/auth/signup", "/api/auth/login",
                                "/api/auth/csrf", "/api/auth/google/pending", "/api/auth/google/complete",
                                "/oauth2/**", "/login/oauth2/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/profiles/*").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(exceptions -> exceptions.accessDeniedHandler((request, response, exception) -> {
                    log.warn("Security denied {} {}: {} - {}", request.getMethod(), request.getRequestURI(),
                            exception.getClass().getSimpleName(), exception.getMessage());
                    response.sendError(HttpServletResponse.SC_FORBIDDEN);
                }))
                .logout(logout -> logout.disable())
                .httpBasic(basic -> basic.disable())
                .formLogin(form -> form.disable());

        if (!googleClientId.isBlank() && !googleClientSecret.isBlank()) {
            configured.oauth2Login(oauth -> oauth.successHandler(handler));
        }
        return configured.build();
    }

    /**
     * Supports browser SPAs that send the raw token read from the XSRF-TOKEN cookie
     * in the X-XSRF-TOKEN header, while retaining BREACH protection for request attributes.
     */
    static final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {
        private final CsrfTokenRequestHandler plain = new CsrfTokenRequestAttributeHandler();
        private final CsrfTokenRequestHandler xor = new XorCsrfTokenRequestAttributeHandler();

        @Override
        public void handle(HttpServletRequest request, HttpServletResponse response,
                           Supplier<CsrfToken> csrfToken) {
            this.xor.handle(request, response, csrfToken);
            // Force deferred token creation so CookieCsrfTokenRepository writes XSRF-TOKEN.
            csrfToken.get();
        }

        @Override
        public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
            String headerValue = request.getHeader(csrfToken.getHeaderName());
            boolean cookiePresent = false;
            boolean headerMatchesCookie = false;
            jakarta.servlet.http.Cookie[] cookies = request.getCookies();
            if (cookies != null) {
                for (jakarta.servlet.http.Cookie cookie : cookies) {
                    if ("XSRF-TOKEN".equals(cookie.getName())) {
                        cookiePresent = true;
                        headerMatchesCookie = StringUtils.hasText(headerValue)
                                && cookie.getValue().equals(headerValue);
                        break;
                    }
                }
            }
            CsrfTokenRequestHandler handler = StringUtils.hasText(headerValue) ? this.plain : this.xor;
            String resolved = handler.resolveCsrfTokenValue(request, csrfToken);
            log.warn("CSRF token resolution {} {}: headerPresent={}, cookiePresent={}, headerMatchesCookie={}, resolvedPresent={}",
                    request.getMethod(), request.getRequestURI(), StringUtils.hasText(headerValue),
                    cookiePresent, headerMatchesCookie, StringUtils.hasText(resolved));
            return resolved;
        }
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(origin));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Content-Type", "X-XSRF-TOKEN", "X-Requested-With"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
