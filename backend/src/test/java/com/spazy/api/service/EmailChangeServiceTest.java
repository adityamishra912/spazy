package com.spazy.api.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

import com.spazy.api.model.AuthMode;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

class EmailChangeServiceTest {
    @Test
    void rejectsEmailChangeWhenCurrentPasswordIsWrong() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        UserRepository users = mock(UserRepository.class);
        ObjectProvider<JavaMailSender> senders = mock(ObjectProvider.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
        EmailChangeService service = new EmailChangeService(
                jdbc, users, encoder, senders, "https://spazy.example",
                "noreply@spazy.example", "smtp.example");

        User user = new User();
        user.setEmail("old@example.com");
        user.setAuthMode(AuthMode.EMAIL);
        user.setPasswordHash(encoder.encode("CorrectPassword123"));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.requestChange(user, "new@example.com", "WrongPassword123"));

        org.junit.jupiter.api.Assertions.assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatusCode());
        verifyNoInteractions(jdbc, senders);
        verify(users, never()).existsByEmailIgnoreCase(anyString());
    }

    @Test
    void googleAccountsCannotChangeTheirEmailThroughPasswordFlow() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        UserRepository users = mock(UserRepository.class);
        ObjectProvider<JavaMailSender> senders = mock(ObjectProvider.class);
        EmailChangeService service = new EmailChangeService(
                jdbc, users, new BCryptPasswordEncoder(4), senders,
                "https://spazy.example", "noreply@spazy.example", "smtp.example");

        User user = new User();
        user.setEmail("google@example.com");
        user.setAuthMode(AuthMode.GOOGLE);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.requestChange(user, "new@example.com", "whatever"));

        org.junit.jupiter.api.Assertions.assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(jdbc, senders);
    }
}
