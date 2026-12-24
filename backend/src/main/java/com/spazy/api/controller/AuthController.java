package com.spazy.api.controller;

import com.spazy.api.model.AuthMode;
import com.spazy.api.model.User;
import com.spazy.api.repository.UserRepository;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.*;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.*;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final SecurityContextRepository contexts;

    public AuthController(UserRepository users, PasswordEncoder passwords, SecurityContextRepository contexts) {
        this.users = users;
        this.passwords = passwords;
        this.contexts = contexts;
    }

    @PostMapping("/signup")
    @Transactional
    public UserResponse signup(@Valid @RequestBody SignupRequest body, HttpServletRequest request, HttpServletResponse response) {
        String email = body.email().trim().toLowerCase(Locale.ROOT);
        String username = body.username().trim();
        validatePassword(body.password());

        if (users.existsByEmailIgnoreCase(email)) throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered.");
        if (users.existsByUsernameIgnoreCase(username)) throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already taken.");

        User user = new User();
        user.setName(body.name().trim());
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwords.encode(body.password()));
        user.setAuthMode(AuthMode.EMAIL);

        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email or username is already in use.");
        }

        authenticate(email, request, response);
        return UserResponse.from(user);
    }

    @PostMapping("/login")
    @Transactional(readOnly = true)
    public UserResponse login(@Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        User user = users.findByEmailIgnoreCase(body.email().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
        if (user.getPasswordHash() == null || !passwords.matches(body.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
        authenticate(user.getEmail(), request, response);
        return UserResponse.from(user);
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(HttpServletRequest request) {
        // The request attribute may contain an XOR-masked token. The SPA header
        // must carry the raw token stored by CookieCsrfTokenRepository instead.
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("XSRF-TOKEN".equals(cookie.getName())) {
                    return Map.of("token", cookie.getValue());
                }
            }
        }
        throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                "CSRF cookie was not created. Refresh and try again.");
    }

    @GetMapping("/me")
    public UserResponse me() {
        User user = users.findByEmailIgnoreCase(currentEmail())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return UserResponse.from(user);
    }

    @GetMapping("/google/pending")
    public Map<String, String> pending(HttpServletRequest request) {
        Object value = request.getSession(false) == null ? null : request.getSession(false).getAttribute("GOOGLE_PENDING");
        if (!(value instanceof Map<?, ?> map)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No Google signup is pending.");
        return Map.of("email", String.valueOf(map.get("email")), "name", String.valueOf(map.get("name")));
    }

    @PostMapping("/google/complete")
    @Transactional
    public UserResponse complete(@Valid @RequestBody GoogleComplete body, HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("GOOGLE_PENDING");
        if (!(value instanceof Map<?, ?> map)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Google signup session expired. Please try again.");

        String email = String.valueOf(map.get("email"));
        String username = body.username().trim();
        if (users.existsByEmailIgnoreCase(email)) throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered. Log in instead.");
        if (users.existsByUsernameIgnoreCase(username)) throw new ResponseStatusException(HttpStatus.CONFLICT, "This username is already taken.");

        User user = new User();
        user.setEmail(email);
        user.setName(String.valueOf(map.get("name")));
        user.setUsername(username);
        user.setAuthMode(AuthMode.GOOGLE);
        String avatar = String.valueOf(map.get("avatarUrl"));
        user.setAvatarUrl(avatar.isBlank() ? null : avatar);

        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email or username is already in use.");
        }

        session.removeAttribute("GOOGLE_PENDING");
        authenticate(email, request, response);
        return UserResponse.from(user);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session != null) session.invalidate();
        SecurityContextHolder.clearContext();
    }

    private void authenticate(String email, HttpServletRequest request, HttpServletResponse response) {
        request.getSession(true);
        request.changeSessionId();
        var authentication = new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority("ROLE_USER")));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }

    private String currentEmail() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        if (authentication.getPrincipal() instanceof String email) return email;
        if (authentication.getPrincipal() instanceof OAuth2User google) {
            String email = google.getAttribute("email");
            if (email != null) return email;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
    }

    private static void validatePassword(String password) {
        if (password.length() < 7
                || !Pattern.compile("[A-Z]").matcher(password).find()
                || !Pattern.compile("[a-z]").matcher(password).find()
                || !Pattern.compile("[0-9]").matcher(password).find()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Password must be at least 7 characters and include uppercase, lowercase and a number.");
        }
    }

    public record SignupRequest(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(min = 7, max = 100) String password,
            @NotBlank @Size(min = 1, max = 80) String name,
            @NotBlank @Size(min = 3, max = 24)
            @jakarta.validation.constraints.Pattern(regexp = "^[a-zA-Z0-9_.]+$") String username
    ) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record GoogleComplete(
            @NotBlank @Size(min = 3, max = 24)
            @jakarta.validation.constraints.Pattern(regexp = "^[a-zA-Z0-9_.]+$") String username
    ) {}

    public record UserResponse(
            String id, String name, String username, String email,
            String avatarUrl, String bio, String authMode
    ) {
        static UserResponse from(User user) {
            return new UserResponse(user.getId().toString(), user.getName(), user.getUsername(),
                    user.getEmail(), user.getAvatarUrl(), user.getBio(), user.getAuthMode().name());
        }
    }
}
