package com.spazy.api.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.spazy.api.model.AuthMode;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;

class AuthControllerSessionTest {
    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void successfulLoginRotatesAndPersistsAuthenticatedSession() {
        UserRepository users = mock(UserRepository.class);
        BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(4);
        String email = "person@example.com";
        String rawPassword = "ValidPassword123";

        User user = new User();
        org.springframework.test.util.ReflectionTestUtils.setField(user, "id", UUID.randomUUID());
        user.setName("Test Person");
        user.setUsername("test_person");
        user.setEmail(email);
        user.setAuthMode(AuthMode.EMAIL);
        user.setPasswordHash(passwords.encode(rawPassword));
        when(users.findByEmailIgnoreCase(email)).thenReturn(Optional.of(user));

        HttpSessionSecurityContextRepository contexts = new HttpSessionSecurityContextRepository();
        AuthController controller = new AuthController(users, passwords, contexts);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.getSession(true);
        String originalSessionId = request.getSession().getId();

        controller.login(new AuthController.LoginRequest(email, rawPassword),
                request, new MockHttpServletResponse());

        assertNotEquals(originalSessionId, request.getSession().getId());
        SecurityContext storedContext = (SecurityContext) request.getSession().getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        assertNotNull(storedContext);
        assertEquals(email, storedContext.getAuthentication().getPrincipal());
    }
}
