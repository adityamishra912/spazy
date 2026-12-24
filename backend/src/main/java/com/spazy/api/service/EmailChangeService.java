package com.spazy.api.service;

import com.spazy.api.model.AuthMode;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EmailChangeService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final long TOKEN_LIFETIME_SECONDS = 30 * 60;
    private final JdbcTemplate jdbc;
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final ObjectProvider<JavaMailSender> mailSenders;
    private final String frontendUrl;
    private final String fromAddress;
    private final String smtpHost;

    public EmailChangeService(JdbcTemplate jdbc, UserRepository users, PasswordEncoder passwords,
            ObjectProvider<JavaMailSender> mailSenders,
            @Value("${app.frontend-url}") String frontendUrl,
            @Value("${app.mail.from:noreply@spazy.app}") String fromAddress,
            @Value("${spring.mail.host:}") String smtpHost) {
        this.jdbc = jdbc;
        this.users = users;
        this.passwords = passwords;
        this.mailSenders = mailSenders;
        this.frontendUrl = frontendUrl;
        this.fromAddress = fromAddress;
        this.smtpHost = smtpHost;
    }

    @Transactional
    public void requestChange(User user, String requestedEmail, String currentPassword) {
        requireEmailAccount(user);
        if (user.getPasswordHash() == null || !passwords.matches(currentPassword, user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Your current password is incorrect.");
        }
        String newEmail = requestedEmail.trim().toLowerCase(java.util.Locale.ROOT);
        if (newEmail.equalsIgnoreCase(user.getEmail())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That is already your account email.");
        }
        if (users.existsByEmailIgnoreCase(newEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email address is already registered.");
        }

        JavaMailSender sender = smtpHost.isBlank() ? null : mailSenders.getIfAvailable();
        if (sender == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Email delivery is not configured yet. Set the production SMTP environment variables first.");
        }

        Long recentRequests = jdbc.queryForObject("""
                select count(*) from public.email_change_tokens
                where user_id = ? and created_at > now() - interval '1 hour'
                """, Long.class, user.getId());
        if (recentRequests != null && recentRequests >= 3) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many email change requests. Try again in an hour.");
        }

        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        String tokenHash = sha256(token);
        Instant expiresAt = Instant.now().plusSeconds(TOKEN_LIFETIME_SECONDS);

        jdbc.update("delete from public.email_change_tokens where user_id = ? and used_at is null",
                user.getId());
        jdbc.update("""
                insert into public.email_change_tokens(user_id,new_email,token_hash,expires_at)
                values (?,?,?,?)
                """, user.getId(), newEmail, tokenHash, java.sql.Timestamp.from(expiresAt));

        String link = frontendUrl.replaceAll("/+$", "") + "/account/verify-email?token=" +
                java.net.URLEncoder.encode(token, StandardCharsets.UTF_8);
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(newEmail);
        message.setSubject("Verify your new spaZy email address");
        message.setText("You requested to change your spaZy account email. Verify the new address within 30 minutes:\n\n"
                + link + "\n\nIf you did not request this change, you can ignore this email.");
        try {
            sender.send(message);
        } catch (RuntimeException exception) {
            jdbc.update("delete from public.email_change_tokens where token_hash = ?", tokenHash);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "We could not send the verification email. Check the mail configuration and try again.");
        }
    }

    @Transactional
    public void confirmChange(String rawToken) {
        if (rawToken == null || rawToken.isBlank() || rawToken.length() > 200) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email verification link is invalid.");
        }
        String tokenHash = sha256(rawToken);
        var tokens = jdbc.query("""
                select id, user_id, new_email, expires_at, used_at
                from public.email_change_tokens where token_hash = ?
                """, (rs, row) -> new TokenRow(
                rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class),
                rs.getString("new_email"), rs.getTimestamp("expires_at").toInstant(),
                rs.getTimestamp("used_at") == null ? null : rs.getTimestamp("used_at").toInstant()), tokenHash);
        if (tokens.isEmpty()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email verification link is invalid or has expired.");
        TokenRow token = tokens.getFirst();
        if (token.usedAt() != null || token.expiresAt().isBefore(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This email verification link is invalid or has expired.");
        }

        User user = users.findById(token.userId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "This account no longer exists."));
        if (users.existsByEmailIgnoreCase(token.newEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That email address is now in use. Request another address.");
        }
        user.setEmail(token.newEmail());
        users.saveAndFlush(user);
        jdbc.update("update public.email_change_tokens set used_at = now() where id = ?", token.id());
        jdbc.update("delete from public.email_change_tokens where user_id = ? and id <> ?", user.getId(), token.id());
    }

    private static void requireEmailAccount(User user) {
        if (user.getAuthMode() != AuthMode.EMAIL) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "This account uses Google sign-in. Manage its email through your Google account.");
        }
    }

    private static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable.", exception);
        }
    }

    private record TokenRow(UUID id, UUID userId, String newEmail, Instant expiresAt, Instant usedAt) {}
}
