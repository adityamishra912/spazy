package com.spazy.api.controller;

import com.spazy.api.model.AuthMode;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import com.spazy.api.service.EmailChangeService;
import com.spazy.api.service.PasswordPolicy;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/account")
public class AccountSecurityController {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final EmailChangeService emailChanges;

    public AccountSecurityController(UserRepository users, PasswordEncoder passwords,
            EmailChangeService emailChanges) {
        this.users = users;
        this.passwords = passwords;
        this.emailChanges = emailChanges;
    }

    @GetMapping("/security")
    public SecurityResponse security() {
        User user = currentUser();
        return new SecurityResponse(user.getEmail(), user.getAuthMode().name(),
                user.getAuthMode() == AuthMode.EMAIL);
    }

    @PostMapping("/email-change/request")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void requestEmailChange(@Valid @RequestBody EmailChangeRequest body) {
        emailChanges.requestChange(currentUser(), body.newEmail(), body.currentPassword());
    }

    @PostMapping("/email-change/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirmEmailChange(@Valid @RequestBody ConfirmEmailChange body,
            HttpServletRequest request) {
        emailChanges.confirmChange(body.token());
        invalidateCurrentSession(request);
    }

    @PostMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void changePassword(@Valid @RequestBody ChangePasswordRequest body,
            HttpServletRequest request) {
        User user = currentUser();
        if (user.getAuthMode() != AuthMode.EMAIL || user.getPasswordHash() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password management is handled by your Google account.");
        }
        if (!passwords.matches(body.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Your current password is incorrect.");
        }
        PasswordPolicy.validate(body.newPassword());
        if (passwords.matches(body.newPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a new password that is different from your current one.");
        }
        user.setPasswordHash(passwords.encode(body.newPassword()));
        users.saveAndFlush(user);
        invalidateCurrentSession(request);
    }

    private User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        Object principal = authentication.getPrincipal();
        String email = principal instanceof String value ? value
                : principal instanceof OAuth2User google ? google.getAttribute("email") : null;
        if (email == null || email.isBlank()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        return users.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private static void invalidateCurrentSession(HttpServletRequest request) {
        if (request.getSession(false) != null) request.getSession(false).invalidate();
        SecurityContextHolder.clearContext();
    }

    public record SecurityResponse(String email, String authMode, boolean passwordChangeAvailable) {}
    public record EmailChangeRequest(@NotBlank @Email @Size(max = 320) String newEmail,
            @NotBlank String currentPassword) {}
    public record ConfirmEmailChange(@NotBlank @Size(max = 200) String token) {}
    public record ChangePasswordRequest(@NotBlank String currentPassword,
            @NotBlank @Size(min = 10, max = 100) String newPassword) {}
}
