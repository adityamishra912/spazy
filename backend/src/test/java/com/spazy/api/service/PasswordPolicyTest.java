package com.spazy.api.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class PasswordPolicyTest {
    @Test
    void acceptsStrongPassword() {
        assertDoesNotThrow(() -> PasswordPolicy.validate("StrongPassword123"));
    }

    @Test
    void rejectsShortPassword() {
        assertThrows(ResponseStatusException.class, () -> PasswordPolicy.validate("Abc123"));
    }

    @Test
    void rejectsPasswordWithoutDigit() {
        assertThrows(ResponseStatusException.class, () -> PasswordPolicy.validate("LongPasswordOnly"));
    }

    @Test
    void rejectsPasswordWithoutMixedCase() {
        assertThrows(ResponseStatusException.class, () -> PasswordPolicy.validate("longpassword123"));
    }
}
